import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import { connectDB, disconnectDB } from "../src/config/db.js";
import { Admin } from "../src/models/Admin.model.js";
import { Media } from "../src/models/Media.model.js";
import { Profile } from "../src/models/Profile.model.js";
import { Project } from "../src/models/Project.model.js";
import { SiteSettings } from "../src/models/SiteSettings.model.js";
import { Testimonial } from "../src/models/Testimonial.model.js";
import { deleteMediaFile } from "../src/services/media.service.js";
import {
  cleanupOrphanedLocalFiles,
  getStorageStats,
  migrateSingleMedia,
  recoverInterruptedMigrations,
  retryFailedMigrations,
  runMigrationBatch,
} from "../src/services/migration.service.js";
import { getLocalUploadRoot } from "../src/services/storage/LocalStorageProvider.js";

const TEST_DB_URI = "mongodb://127.0.0.1:27017/portfolio_migration_test";

// Valid 1x1 PNG binary header + bytes
const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
]);

describe("Media Storage Fallback & Automatic Cloud Migration", () => {
  const agent = request.agent(app);

  before(async () => {
    await connectDB(TEST_DB_URI);
    await Promise.all([
      Admin.deleteMany({}),
      Media.deleteMany({}),
      Profile.deleteMany({}),
      Project.deleteMany({}),
      SiteSettings.deleteMany({}),
      Testimonial.deleteMany({}),
    ]);

    await Admin.create({
      name: "Migration Admin",
      email: "migadmin@example.com",
      password: "StrongPassword123!",
      role: "admin",
      isActive: true,
    });

    await agent
      .post("/api/v1/admin/auth/login")
      .send({ email: "migadmin@example.com", password: "StrongPassword123!" })
      .expect(200);
  });

  after(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Media.deleteMany({}),
      Profile.deleteMany({}),
      Project.deleteMany({}),
      SiteSettings.deleteMany({}),
      Testimonial.deleteMany({}),
    ]);
    await fs.rm(path.join(getLocalUploadRoot(), "migtest"), {
      recursive: true,
      force: true,
    });
    await disconnectDB();
  });

  it("1-2. Uploads locally when Cloudinary is unconfigured and stores metadata in MongoDB", async () => {
    const res = await agent
      .post("/api/v1/admin/media/upload")
      .field("folder", "migtest")
      .field("altText", "Fallback PNG")
      .attach("file", VALID_PNG_BUFFER, {
        filename: "avatar.png",
        contentType: "image/png",
      })
      .expect(201);

    assert.equal(res.body.success, true);
    const media = res.body.data.media;
    assert.equal(media.storageProvider, "local");
    assert.equal(media.migrationStatus, "LOCAL");
    assert.ok(media.publicUrl.includes("/uploads/migtest/"));

    const stat = await fs.stat(media.localPath);
    assert.ok(stat.isFile());

    // Local file should be served over HTTP /uploads
    const relPath = media.storageKey;
    const serveRes = await request(app).get(`/uploads/${relPath}`).expect(200);
    assert.ok(serveRes.body.length > 0);
  });

  it("3-9. Migrates local media to cloud, updates all DB refs, public API returns cloud URL, and deletes local file", async () => {
    const uploadRes = await agent
      .post("/api/v1/admin/media/upload")
      .field("folder", "migtest")
      .attach("file", VALID_PNG_BUFFER, {
        filename: "project-thumb.png",
        contentType: "image/png",
      })
      .expect(201);

    const media = uploadRes.body.data.media;
    const localUrl = media.publicUrl;
    const localKey = media.storageKey;
    const localPath = media.localPath;

    // Reference the local URL across Profile, Project (thumbnail + gallery), SiteSettings, Testimonial
    await Profile.create({
      fullName: "Alex Mercer",
      headline: "Full Stack",
      shortBio: "Building scalable apps.",
      avatar: { url: localUrl, publicId: localKey, alt: "Alex" },
    });
    await SiteSettings.create({
      siteTitle: "Alex Portfolio",
      logo: { url: localUrl, publicId: localKey, alt: "Logo" },
    });
    await Project.create({
      title: "Migration Project",
      slug: "migration-project",
      shortDescription: "Testing media migration reference sync.",
      category: "fullstack",
      status: "published",
      thumbnail: { url: localUrl, publicId: localKey, alt: "Thumb" },
      gallery: [{ url: localUrl, publicId: localKey, alt: "Shot 1" }],
    });
    await Testimonial.create({
      clientName: "Elena",
      review: "Great work on our platform!",
      avatar: { url: localUrl, publicId: localKey, alt: "Elena" },
      isApproved: true,
      isPublished: true,
    });

    // Reference check blocks accidental deletion without ?force=true
    await assert.rejects(
      () => deleteMediaFile(media._id),
      /referenced by/i
    );

    let uploadCalls = 0;
    const mockCloud = {
      name: "cloudinary",
      isAvailable: () => true,
      async upload() {
        uploadCalls += 1;
        const key = `migtest/migrated-${uploadCalls}`;
        const url = `https://res.cloudinary.com/demo/image/upload/v1/${key}.png`;
        return {
          storageProvider: "cloudinary",
          storageKey: key,
          storedFileName: `migrated-${uploadCalls}.png`,
          cloudUrl: url,
          publicUrl: url,
          format: "png",
          bytes: VALID_PNG_BUFFER.length,
          width: 1,
          height: 1,
        };
      },
      async verifyUrl(url) {
        return url.startsWith("https://res.cloudinary.com/");
      },
      async delete() {},
    };

    const batchResult = await runMigrationBatch({ cloudProvider: mockCloud });
    assert.equal(batchResult.failed, 0);
    assert.ok(batchResult.migrated >= 1);
    assert.ok(uploadCalls >= 1);

    const updatedMedia = await Media.findById(media._id).lean();
    assert.equal(updatedMedia.storageProvider, "cloudinary");
    assert.equal(updatedMedia.migrationStatus, "MIGRATED");
    assert.ok(updatedMedia.cloudUrl.startsWith("https://res.cloudinary.com/"));
    assert.equal(updatedMedia.publicUrl, updatedMedia.cloudUrl);
    assert.equal(updatedMedia.localPath, "");
    const migratedCloudUrl = updatedMedia.cloudUrl;

    // Local file must be deleted after migration
    await assert.rejects(() => fs.stat(localPath));

    // Public API now serves cloud URL
    const pubProj = await request(app)
      .get("/api/v1/projects/migration-project")
      .expect(200);
    assert.equal(pubProj.body.data.project.thumbnail.url, migratedCloudUrl);
    assert.equal(pubProj.body.data.project.gallery[0].url, migratedCloudUrl);

    const pubPortfolio = await request(app).get("/api/v1/portfolio").expect(200);
    assert.equal(pubPortfolio.body.data.profile.avatar.url, migratedCloudUrl);
    assert.equal(pubPortfolio.body.data.settings.logo.url, migratedCloudUrl);
    assert.equal(pubPortfolio.body.data.testimonials[0].avatar.url, migratedCloudUrl);
  });

  it("10. Cloud upload failure marks FAILED and preserves local file", async () => {
    const uploadRes = await agent
      .post("/api/v1/admin/media/upload")
      .field("folder", "migtest")
      .attach("file", VALID_PNG_BUFFER, {
        filename: "fail-upload.png",
        contentType: "image/png",
      })
      .expect(201);

    const mediaDoc = await Media.findById(uploadRes.body.data.media._id);
    const localPath = mediaDoc.localPath;

    const failingCloud = {
      name: "cloudinary",
      isAvailable: () => true,
      async upload() {
        throw new Error("Simulated Cloudinary network outage");
      },
      async verifyUrl() {
        return false;
      },
    };

    const res = await migrateSingleMedia(mediaDoc, {
      cloudProvider: failingCloud,
    });
    assert.equal(res.status, "failed");

    const reloaded = await Media.findById(mediaDoc._id).lean();
    assert.equal(reloaded.migrationStatus, "FAILED");
    assert.match(reloaded.lastMigrationError, /outage/i);

    // Local file MUST still exist
    const stat = await fs.stat(localPath);
    assert.ok(stat.isFile());
  });

  it("11 & 13. DB sync failure preserves local file, and retry syncs DB without duplicate cloud upload", async () => {
    const uploadRes = await agent
      .post("/api/v1/admin/media/upload")
      .field("folder", "migtest")
      .attach("file", VALID_PNG_BUFFER, {
        filename: "db-fail.png",
        contentType: "image/png",
      })
      .expect(201);

    const mediaDoc = await Media.findById(uploadRes.body.data.media._id);
    const localPath = mediaDoc.localPath;
    const cloudUrl = "https://res.cloudinary.com/demo/image/upload/v1/migtest/no-dup.png";
    let cloudUploadCount = 0;

    const cloudProvider = {
      name: "cloudinary",
      isAvailable: () => true,
      async upload() {
        cloudUploadCount += 1;
        return {
          storageProvider: "cloudinary",
          storageKey: "migtest/no-dup",
          storedFileName: "no-dup.png",
          cloudUrl,
          publicUrl: cloudUrl,
          format: "png",
          bytes: VALID_PNG_BUFFER.length,
        };
      },
      async verifyUrl() {
        return true;
      },
    };

    // First attempt: cloud upload succeeds, DB sync throws
    const failResult = await migrateSingleMedia(mediaDoc, {
      cloudProvider,
      refSyncFn: async () => {
        throw new Error("Simulated MongoDB write error");
      },
    });
    assert.equal(failResult.status, "failed");
    assert.equal(cloudUploadCount, 1);

    // Local file MUST still exist
    const stat = await fs.stat(localPath);
    assert.ok(stat.isFile());

    // Retry: must NOT call cloudProvider.upload() a second time!
    const retryDoc = await Media.findById(mediaDoc._id);
    const okResult = await migrateSingleMedia(retryDoc, { cloudProvider });
    assert.equal(okResult.status, "migrated");
    assert.equal(cloudUploadCount, 1);

    // Local file deleted after retry succeeds
    await assert.rejects(() => fs.stat(localPath));
  });

  it("12 & 14. Crash recovery resets stuck MIGRATING jobs and concurrent runs are deduplicated", async () => {
    const uploadRes = await agent
      .post("/api/v1/admin/media/upload")
      .field("folder", "migtest")
      .attach("file", VALID_PNG_BUFFER, {
        filename: "crash-recover.png",
        contentType: "image/png",
      })
      .expect(201);

    const id = uploadRes.body.data.media._id;
    await Media.findByIdAndUpdate(id, { migrationStatus: "MIGRATING" });

    // Simulate server restart recovery without auto-starting
    await recoverInterruptedMigrations({
      name: "cloudinary",
      isAvailable: () => false,
    });

    const recovered = await Media.findById(id).lean();
    assert.equal(recovered.migrationStatus, "PENDING");

    // Concurrent batch calls
    let uploads = 0;
    const slowCloud = {
      name: "cloudinary",
      isAvailable: () => true,
      async upload() {
        uploads += 1;
        await new Promise((r) => setTimeout(r, 40));
        return {
          storageProvider: "cloudinary",
          storageKey: `migtest/slow-${uploads}`,
          storedFileName: "slow.png",
          cloudUrl: `https://res.cloudinary.com/demo/image/upload/v1/migtest/slow-${uploads}.png`,
          publicUrl: `https://res.cloudinary.com/demo/image/upload/v1/migtest/slow-${uploads}.png`,
          format: "png",
          bytes: VALID_PNG_BUFFER.length,
        };
      },
      async verifyUrl() {
        return true;
      },
    };

    const [r1, r2] = await Promise.all([
      runMigrationBatch({ cloudProvider: slowCloud }),
      runMigrationBatch({ cloudProvider: slowCloud }),
    ]);

    assert.ok(r1.alreadyRunning || r2.alreadyRunning);
    assert.equal(uploads, 1);
  });

  it("15. Orphan cleanup removes unreferenced local files while sparing active/tracked files", async () => {
    const orphanDir = path.join(getLocalUploadRoot(), "migtest");
    await fs.mkdir(orphanDir, { recursive: true });
    const orphanFile = path.join(orphanDir, "orphan-untracked.png");
    await fs.writeFile(orphanFile, VALID_PNG_BUFFER);

    // Also create a tracked local upload that MUST NOT be deleted by cleanup
    const trackedRes = await agent
      .post("/api/v1/admin/media/upload")
      .field("folder", "migtest")
      .attach("file", VALID_PNG_BUFFER, {
        filename: "tracked-keep.png",
        contentType: "image/png",
      })
      .expect(201);
    const trackedPath = trackedRes.body.data.media.localPath;

    const cleanupRes = await cleanupOrphanedLocalFiles();
    assert.ok(cleanupRes.removedCount >= 1);
    assert.ok(cleanupRes.skippedReferencedCount >= 1);

    await assert.rejects(() => fs.stat(orphanFile));
    const kept = await fs.stat(trackedPath);
    assert.ok(kept.isFile());

    // Stats & unconfigured migration endpoints return strict 3-key envelopes
    const statsRes = await agent.get("/api/v1/admin/media/stats").expect(200);
    assert.deepEqual(Object.keys(statsRes.body).sort(), [
      "data",
      "message",
      "success",
    ]);

    const unconfMigrate = await agent
      .post("/api/v1/admin/media/migrate")
      .expect(400);
    assert.equal(unconfMigrate.body.success, false);
    assert.deepEqual(Object.keys(unconfMigrate.body).sort(), [
      "data",
      "message",
      "success",
    ]);

    const stats = await getStorageStats();
    assert.ok(typeof stats.total === "number");

    await retryFailedMigrations({
      name: "cloudinary",
      isAvailable: () => true,
      async upload() {
        return {
          storageProvider: "cloudinary",
          storageKey: "migtest/retried",
          storedFileName: "retried.png",
          cloudUrl: "https://res.cloudinary.com/demo/image/upload/v1/migtest/retried.png",
          publicUrl: "https://res.cloudinary.com/demo/image/upload/v1/migtest/retried.png",
          format: "png",
          bytes: VALID_PNG_BUFFER.length,
        };
      },
      async verifyUrl() {
        return true;
      },
    });
  });
});
