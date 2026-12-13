import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { triggerFrontendRevalidation } from "../helpers/revalidateHelper.js";
import { Media } from "../models/Media.model.js";
import { Profile } from "../models/Profile.model.js";
import { Project } from "../models/Project.model.js";
import { SiteSettings } from "../models/SiteSettings.model.js";
import { Testimonial } from "../models/Testimonial.model.js";
import { AppError } from "../utils/AppError.js";
import { findMediaReferences } from "./media.service.js";
import { CloudinaryStorageProvider } from "./storage/CloudinaryStorageProvider.js";
import {
  getLocalUploadRoot,
  LocalStorageProvider,
} from "./storage/LocalStorageProvider.js";
import { resolveActiveProvider } from "./storage/StorageService.js";

let isMigrationRunning = false;

export const getMigrationRunState = () => isMigrationRunning;

export const getStorageStats = async (
  cloudProvider = CloudinaryStorageProvider
) => {
  const activeProvider = resolveActiveProvider(cloudProvider).name;
  const baseFilter = { isDeleted: { $ne: true } };

  const [total, local, cloud, pending, migrating, migrated, failed, failedItems] =
    await Promise.all([
      Media.countDocuments(baseFilter),
      Media.countDocuments({ ...baseFilter, storageProvider: "local" }),
      Media.countDocuments({ ...baseFilter, storageProvider: "cloudinary" }),
      Media.countDocuments({
        ...baseFilter,
        migrationStatus: { $in: ["LOCAL", "PENDING"] },
      }),
      Media.countDocuments({ ...baseFilter, migrationStatus: "MIGRATING" }),
      Media.countDocuments({ ...baseFilter, migrationStatus: "MIGRATED" }),
      Media.countDocuments({ ...baseFilter, migrationStatus: "FAILED" }),
      Media.find({ ...baseFilter, migrationStatus: "FAILED" })
        .select("originalName publicId migrationAttempts lastMigrationError updatedAt")
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean(),
    ]);

  return {
    activeProvider,
    cloudinaryConfigured: cloudProvider.isAvailable(),
    total,
    local,
    cloud,
    pending,
    migrating,
    migrated,
    failed,
    isRunning: isMigrationRunning,
    failedItems,
  };
};

export const syncDatabaseReferences = async ({
  oldUrl,
  oldKey,
  newUrl,
  newKey,
}) => {
  const matchValues = [oldUrl, oldKey].filter(Boolean);
  if (matchValues.length === 0) return;

  await Promise.all([
    Profile.updateMany(
      { "avatar.url": { $in: matchValues } },
      { $set: { "avatar.url": newUrl, "avatar.publicId": newKey } }
    ),
    Profile.updateMany(
      { "avatar.publicId": { $in: matchValues } },
      { $set: { "avatar.url": newUrl, "avatar.publicId": newKey } }
    ),
    Profile.updateMany(
      { "resume.url": { $in: matchValues } },
      { $set: { "resume.url": newUrl, "resume.publicId": newKey } }
    ),
    Profile.updateMany(
      { "resume.publicId": { $in: matchValues } },
      { $set: { "resume.url": newUrl, "resume.publicId": newKey } }
    ),
    SiteSettings.updateMany(
      { "logo.url": { $in: matchValues } },
      { $set: { "logo.url": newUrl, "logo.publicId": newKey } }
    ),
    SiteSettings.updateMany(
      { "logo.publicId": { $in: matchValues } },
      { $set: { "logo.url": newUrl, "logo.publicId": newKey } }
    ),
    SiteSettings.updateMany(
      { "favicon.url": { $in: matchValues } },
      { $set: { "favicon.url": newUrl, "favicon.publicId": newKey } }
    ),
    SiteSettings.updateMany(
      { "favicon.publicId": { $in: matchValues } },
      { $set: { "favicon.url": newUrl, "favicon.publicId": newKey } }
    ),
    SiteSettings.updateMany(
      { "seo.ogImage": { $in: matchValues } },
      { $set: { "seo.ogImage": newUrl } }
    ),
    Project.updateMany(
      { "thumbnail.url": { $in: matchValues } },
      { $set: { "thumbnail.url": newUrl, "thumbnail.publicId": newKey } }
    ),
    Project.updateMany(
      { "thumbnail.publicId": { $in: matchValues } },
      { $set: { "thumbnail.url": newUrl, "thumbnail.publicId": newKey } }
    ),
    Project.updateMany(
      {
        $or: [
          { "gallery.url": { $in: matchValues } },
          { "gallery.publicId": { $in: matchValues } },
        ],
      },
      {
        $set: {
          "gallery.$[elem].url": newUrl,
          "gallery.$[elem].publicId": newKey,
        },
      },
      {
        arrayFilters: [
          {
            $or: [
              { "elem.url": { $in: matchValues } },
              { "elem.publicId": { $in: matchValues } },
            ],
          },
        ],
      }
    ),
    Testimonial.updateMany(
      { "avatar.url": { $in: matchValues } },
      { $set: { "avatar.url": newUrl, "avatar.publicId": newKey } }
    ),
    Testimonial.updateMany(
      { "avatar.publicId": { $in: matchValues } },
      { $set: { "avatar.url": newUrl, "avatar.publicId": newKey } }
    ),
  ]);

  const remainingRefs = await findMediaReferences({
    publicId: oldKey,
    url: oldUrl,
  });
  if (remainingRefs.length > 0) {
    throw new Error(
      `Database references still remain in: ${remainingRefs.join(", ")}`
    );
  }
};

export const migrateSingleMedia = async (
  mediaDoc,
  {
    cloudProvider = CloudinaryStorageProvider,
    refSyncFn = syncDatabaseReferences,
  } = {}
) => {
  if (!mediaDoc || mediaDoc.migrationStatus === "MIGRATED") {
    return { status: "skipped" };
  }

  const oldUrl = mediaDoc.publicUrl || mediaDoc.url;
  const oldKey = mediaDoc.storageKey || mediaDoc.publicId;
  const oldLocalPath = mediaDoc.localPath;

  mediaDoc.migrationStatus = "MIGRATING";
  mediaDoc.migrationAttempts = (mediaDoc.migrationAttempts || 0) + 1;
  await mediaDoc.save();

  try {
    let cloudUrl = mediaDoc.cloudUrl;
    let newKey = mediaDoc.storageKey;
    let storedFileName = mediaDoc.storedFileName;
    let format = mediaDoc.format;
    let bytes = mediaDoc.bytes;
    let width = mediaDoc.width;
    let height = mediaDoc.height;

    // Step 1: Upload only if cloudUrl is not already persisted (idempotency on retry)
    if (!cloudUrl) {
      const existsLocally = await LocalStorageProvider.exists(oldLocalPath);
      if (!existsLocally) {
        throw new Error(`Local file missing at ${oldLocalPath}`);
      }

      const uploaded = await cloudProvider.upload(
        {
          localPath: oldLocalPath,
          mimetype: mediaDoc.mimeType,
          originalname: mediaDoc.originalName,
          size: mediaDoc.fileSize,
        },
        { folder: mediaDoc.folder || "portfolio" }
      );

      cloudUrl = uploaded.cloudUrl;
      newKey = uploaded.storageKey;
      storedFileName = uploaded.storedFileName;
      format = uploaded.format;
      bytes = uploaded.bytes;
      width = uploaded.width;
      height = uploaded.height;

      // Persist cloud metadata before DB sync so retries never upload a duplicate copy
      mediaDoc.cloudUrl = cloudUrl;
      mediaDoc.storageKey = newKey;
      await mediaDoc.save();
    }

    // Step 2: Verify cloud URL is accessible
    const verified = await cloudProvider.verifyUrl(cloudUrl);
    if (!verified) {
      throw new Error("Uploaded cloud URL could not be verified");
    }

    // Step 3: Synchronize all DB references
    await refSyncFn({
      oldUrl,
      oldKey,
      newUrl: cloudUrl,
      newKey,
    });

    // Step 4: Mark Media as MIGRATED
    mediaDoc.url = cloudUrl;
    mediaDoc.publicUrl = cloudUrl;
    mediaDoc.publicId = newKey;
    mediaDoc.storageKey = newKey;
    mediaDoc.storedFileName = storedFileName;
    mediaDoc.storageProvider = "cloudinary";
    mediaDoc.format = format;
    mediaDoc.bytes = bytes;
    mediaDoc.width = width;
    mediaDoc.height = height;
    mediaDoc.migrationStatus = "MIGRATED";
    mediaDoc.lastMigrationError = "";
    mediaDoc.migratedAt = new Date();
    await mediaDoc.save();

    // Step 5: Delete local file only after everything above succeeded
    if (oldLocalPath) {
      await LocalStorageProvider.delete(oldLocalPath);
      mediaDoc.localPath = "";
      await mediaDoc.save();
      console.log(
        JSON.stringify({
          level: "info",
          event: "media_migrated_and_local_cleaned",
          mediaId: mediaDoc._id.toString(),
          newKey,
        })
      );
    }

    return { status: "migrated" };
  } catch (err) {
    mediaDoc.migrationStatus = "FAILED";
    mediaDoc.lastMigrationError =
      err instanceof Error ? err.message : "Unknown migration error";
    await mediaDoc.save();

    console.error(
      JSON.stringify({
        level: "error",
        event: "media_migration_failed",
        mediaId: mediaDoc._id.toString(),
        attempts: mediaDoc.migrationAttempts,
        error: mediaDoc.lastMigrationError,
      })
    );

    return { status: "failed", error: mediaDoc.lastMigrationError };
  }
};

export const runMigrationBatch = async ({
  cloudProvider = CloudinaryStorageProvider,
  refSyncFn = syncDatabaseReferences,
  batchSize = env.MIGRATION_BATCH_SIZE,
  concurrency = env.MIGRATION_CONCURRENCY,
} = {}) => {
  if (isMigrationRunning) {
    return { alreadyRunning: true, processed: 0, migrated: 0, failed: 0 };
  }
  if (!cloudProvider.isAvailable()) {
    return { alreadyRunning: false, processed: 0, migrated: 0, failed: 0 };
  }

  isMigrationRunning = true;
  let processed = 0;
  let migrated = 0;
  let failed = 0;

  try {
    while (true) {
      const candidates = await Media.find({
        isDeleted: { $ne: true },
        storageProvider: "local",
        migrationStatus: { $in: ["LOCAL", "PENDING"] },
        migrationAttempts: { $lt: env.MIGRATION_MAX_ATTEMPTS },
      })
        .sort({ createdAt: 1 })
        .limit(batchSize);

      if (candidates.length === 0) break;

      for (let i = 0; i < candidates.length; i += concurrency) {
        const chunk = candidates.slice(i, i + concurrency);
        const results = await Promise.all(
          chunk.map((doc) =>
            migrateSingleMedia(doc, { cloudProvider, refSyncFn })
          )
        );
        for (const r of results) {
          processed += 1;
          if (r.status === "migrated") migrated += 1;
          if (r.status === "failed") failed += 1;
        }
      }
    }

    if (migrated > 0) {
      triggerFrontendRevalidation();
    }

    return { alreadyRunning: false, processed, migrated, failed };
  } finally {
    isMigrationRunning = false;
  }
};

export const startBackgroundMigration = async (
  cloudProvider = CloudinaryStorageProvider
) => {
  if (!cloudProvider.isAvailable()) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "Cloudinary is not configured or unavailable"
    );
  }

  if (isMigrationRunning) {
    return { started: false, message: "Migration is already running" };
  }

  await Media.updateMany(
    {
      isDeleted: { $ne: true },
      storageProvider: "local",
      migrationStatus: "LOCAL",
    },
    { $set: { migrationStatus: "PENDING" } }
  );

  setImmediate(() => {
    runMigrationBatch({ cloudProvider }).catch((err) => {
      console.error("Background migration worker error:", err);
    });
  });

  return { started: true, message: "Background migration started" };
};

export const retryFailedMigrations = async (
  cloudProvider = CloudinaryStorageProvider
) => {
  if (!cloudProvider.isAvailable()) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "Cloudinary is not configured or unavailable"
    );
  }

  const resetResult = await Media.updateMany(
    {
      isDeleted: { $ne: true },
      storageProvider: "local",
      migrationStatus: "FAILED",
    },
    {
      $set: {
        migrationStatus: "PENDING",
        migrationAttempts: 0,
        lastMigrationError: "",
      },
    }
  );

  if (!isMigrationRunning && resetResult.modifiedCount > 0) {
    setImmediate(() => {
      runMigrationBatch({ cloudProvider }).catch((err) => {
        console.error("Retry migration worker error:", err);
      });
    });
  }

  return { retriedCount: resetResult.modifiedCount };
};

export const recoverInterruptedMigrations = async (
  cloudProvider = CloudinaryStorageProvider
) => {
  await Media.updateMany(
    {
      migrationStatus: "MIGRATING",
      migrationAttempts: { $gte: env.MIGRATION_MAX_ATTEMPTS },
    },
    {
      $set: {
        migrationStatus: "FAILED",
        lastMigrationError: "Interrupted during server restart (max attempts reached)",
      },
    }
  );

  await Media.updateMany(
    {
      migrationStatus: "MIGRATING",
      migrationAttempts: { $lt: env.MIGRATION_MAX_ATTEMPTS },
    },
    { $set: { migrationStatus: "PENDING" } }
  );

  if (resolveActiveProvider(cloudProvider).name === "cloudinary") {
    const pendingCount = await Media.countDocuments({
      isDeleted: { $ne: true },
      storageProvider: "local",
      migrationStatus: { $in: ["LOCAL", "PENDING"] },
      migrationAttempts: { $lt: env.MIGRATION_MAX_ATTEMPTS },
    });

    if (pendingCount > 0 && !isMigrationRunning) {
      setImmediate(() => {
        runMigrationBatch({ cloudProvider }).catch((err) => {
          console.error("Startup migration recovery error:", err);
        });
      });
    }
  }
};

const walkFiles = async (dir) => {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err?.code === "ENOENT") return [];
    throw err;
  }

  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
};

export const cleanupOrphanedLocalFiles = async () => {
  const root = getLocalUploadRoot();
  const files = await walkFiles(root);
  let removedCount = 0;
  let skippedReferencedCount = 0;

  for (const filePath of files) {
    const rel = path.relative(root, filePath).replace(/\\/g, "/");
    const hasMediaRecord = await Media.exists({
      isDeleted: { $ne: true },
      $or: [{ localPath: filePath }, { storageKey: rel }],
    });

    if (hasMediaRecord) {
      skippedReferencedCount += 1;
      continue;
    }

    const baseUrl = env.BACKEND_PUBLIC_URL.replace(/\/+$/, "");
    const possibleUrl = `${baseUrl}/uploads/${rel}`;
    const refs = await findMediaReferences({ publicId: rel, url: possibleUrl });
    if (refs.length > 0) {
      skippedReferencedCount += 1;
      continue;
    }

    await LocalStorageProvider.delete(filePath);
    removedCount += 1;
  }

  return { scannedCount: files.length, removedCount, skippedReferencedCount };
};
