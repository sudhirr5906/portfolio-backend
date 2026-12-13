import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import request from "supertest";
import app from "../src/app.js";
import { connectDB, disconnectDB } from "../src/config/db.js";
import { Admin } from "../src/models/Admin.model.js";
import { ContactMessage } from "../src/models/ContactMessage.model.js";
import { Experience } from "../src/models/Experience.model.js";
import { Profile } from "../src/models/Profile.model.js";
import { Project } from "../src/models/Project.model.js";
import { Service } from "../src/models/Service.model.js";
import { SiteSettings } from "../src/models/SiteSettings.model.js";
import { Skill } from "../src/models/Skill.model.js";
import { Testimonial } from "../src/models/Testimonial.model.js";

const TEST_DB_URI = "mongodb://127.0.0.1:27017/portfolio_platform_test";

const assertStrictEnvelope = (body, expectedSuccess) => {
  const keys = Object.keys(body).sort();
  assert.deepEqual(
    keys,
    ["data", "message", "success"],
    `Response keys must strictly be [data, message, success], got: ${keys.join(", ")}`
  );
  assert.equal(typeof body.success, "boolean");
  assert.equal(typeof body.message, "string");
  if (expectedSuccess !== undefined) {
    assert.equal(body.success, expectedSuccess);
  }
};

describe("Portfolio Platform Backend API", () => {
  const agent = request.agent(app);

  before(async () => {
    await connectDB(TEST_DB_URI);
    await Promise.all([
      Admin.deleteMany({}),
      Profile.deleteMany({}),
      Project.deleteMany({}),
      Skill.deleteMany({}),
      Experience.deleteMany({}),
      Service.deleteMany({}),
      Testimonial.deleteMany({}),
      ContactMessage.deleteMany({}),
      SiteSettings.deleteMany({}),
    ]);

    await Admin.create({
      name: "Test Admin",
      email: "testadmin@example.com",
      password: "StrongPassword123!",
      role: "admin",
      isActive: true,
    });
  });

  after(async () => {
    await Promise.all([
      Admin.deleteMany({}),
      Profile.deleteMany({}),
      Project.deleteMany({}),
      Skill.deleteMany({}),
      Experience.deleteMany({}),
      Service.deleteMany({}),
      Testimonial.deleteMany({}),
      ContactMessage.deleteMany({}),
      SiteSettings.deleteMany({}),
    ]);
    await disconnectDB();
  });

  it("GET /api/v1/health returns strict 3-key envelope with DB status", async () => {
    const res = await request(app).get("/api/v1/health").expect(200);
    assertStrictEnvelope(res.body, true);
    assert.equal(res.body.data.status, "healthy");
    assert.equal(res.body.data.database, "connected");
    assert.equal(typeof res.body.data.responseTimeMs, "number");
    assert.equal(typeof res.body.data.uptimeSeconds, "number");
  });

  it("GET /api/v1/unknown returns 404 with strict 3-key envelope", async () => {
    const res = await request(app).get("/api/v1/does-not-exist").expect(404);
    assertStrictEnvelope(res.body, false);
    assert.equal(res.body.data, null);
  });

  it("Rejects unauthenticated admin requests with 401", async () => {
    const res = await request(app).get("/api/v1/admin/dashboard").expect(401);
    assertStrictEnvelope(res.body, false);
  });

  it("POST /api/v1/admin/auth/login validates input and sets HTTP-only cookies", async () => {
    const badRes = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ email: "invalid-email", password: "" })
      .expect(422);
    assertStrictEnvelope(badRes.body, false);
    assert.ok(Array.isArray(badRes.body.data.errors));

    const res = await agent
      .post("/api/v1/admin/auth/login")
      .send({ email: "testadmin@example.com", password: "StrongPassword123!" })
      .expect(200);

    assertStrictEnvelope(res.body, true);
    assert.equal(res.body.data.admin.email, "testadmin@example.com");
    const cookies = res.headers["set-cookie"] || [];
    assert.ok(
      cookies.some((c) => c.includes("portfolio_access_token") && c.includes("HttpOnly"))
    );
    assert.ok(
      cookies.some((c) => c.includes("portfolio_refresh_token") && c.includes("HttpOnly"))
    );
  });

  it("GET /api/v1/admin/auth/me and POST /api/v1/admin/auth/refresh work", async () => {
    const meRes = await agent.get("/api/v1/admin/auth/me").expect(200);
    assertStrictEnvelope(meRes.body, true);
    assert.equal(meRes.body.data.admin.email, "testadmin@example.com");

    const refreshRes = await agent.post("/api/v1/admin/auth/refresh").expect(200);
    assertStrictEnvelope(refreshRes.body, true);
    assert.equal(refreshRes.body.data.admin.email, "testadmin@example.com");
  });

  it("Admin can update profile & settings and public endpoints return them", async () => {
    const profPatch = await agent
      .patch("/api/v1/admin/profile")
      .send({
        fullName: "Alex Mercer",
        headline: "Full Stack Architect",
        shortBio: "Designing scalable systems with Next.js and Express.",
        email: "alex@mercerdev.io",
        availabilityStatus: "available",
        availabilityText: "Available for work",
      })
      .expect(200);
    assertStrictEnvelope(profPatch.body, true);

    const pubProf = await request(app).get("/api/v1/profile").expect(200);
    assertStrictEnvelope(pubProf.body, true);
    assert.equal(pubProf.body.data.profile.fullName, "Alex Mercer");

    const setPatch = await agent
      .patch("/api/v1/admin/settings")
      .send({ siteTitle: "Alex Mercer Portfolio", defaultTheme: "dark" })
      .expect(200);
    assertStrictEnvelope(setPatch.body, true);

    const pubSet = await request(app).get("/api/v1/settings").expect(200);
    assertStrictEnvelope(pubSet.body, true);
    assert.equal(pubSet.body.data.settings.siteTitle, "Alex Mercer Portfolio");
  });

  it("Admin can create, paginate, filter, search, update, and delete projects", async () => {
    const p1 = await agent
      .post("/api/v1/admin/projects")
      .send({
        title: "Test SaaS Platform",
        shortDescription: "A production-grade SaaS platform for testing APIs.",
        category: "fullstack",
        projectType: "Client Project",
        technologies: ["Next.js", "Express.js", "MongoDB"],
        liveUrl: "https://example.com",
        status: "published",
        featured: true,
      })
      .expect(201);
    assertStrictEnvelope(p1.body, true);
    const id1 = p1.body.data.project._id;
    const slug1 = p1.body.data.project.slug;

    const p2 = await agent
      .post("/api/v1/admin/projects")
      .send({
        title: "Second Backend Engine",
        shortDescription: "High throughput API microservice for analytics.",
        category: "backend",
        technologies: ["Node.js", "MongoDB"],
        status: "published",
        featured: false,
      })
      .expect(201);
    const id2 = p2.body.data.project._id;

    // Pagination
    const page2 = await request(app)
      .get("/api/v1/projects?page=2&limit=1")
      .expect(200);
    assertStrictEnvelope(page2.body, true);
    assert.equal(page2.body.data.projects.length, 1);
    assert.equal(page2.body.data.pagination.totalRecords, 2);
    assert.equal(page2.body.data.pagination.totalPages, 2);

    // Filter & Search
    const filtered = await request(app)
      .get("/api/v1/projects?category=backend&search=Microservice")
      .expect(200);
    assert.equal(filtered.body.data.projects.length, 1);
    assert.equal(filtered.body.data.projects[0].title, "Second Backend Engine");

    // Detail by slug
    const detail = await request(app).get(`/api/v1/projects/${slug1}`).expect(200);
    assertStrictEnvelope(detail.body, true);
    assert.equal(detail.body.data.project.projectType, "Client Project");

    // Draft isolation
    await agent
      .patch(`/api/v1/admin/projects/${id1}`)
      .send({ status: "draft" })
      .expect(200);
    const afterDraft = await request(app).get("/api/v1/projects").expect(200);
    assert.equal(afterDraft.body.data.projects.length, 1);

    await agent.delete(`/api/v1/admin/projects/${id1}`).expect(200);
    await agent.delete(`/api/v1/admin/projects/${id2}`).expect(200);
  });

  it("Admin can manage skills, experiences (with date validation), services, and testimonials", async () => {
    // Skills
    const skillRes = await agent
      .post("/api/v1/admin/skills")
      .send({ name: "TypeScript", category: "frontend", isEnabled: true })
      .expect(201);
    const skillId = skillRes.body.data.skill._id;
    const pubSkills = await request(app).get("/api/v1/skills").expect(200);
    assert.equal(pubSkills.body.data.skills.length, 1);
    await agent.delete(`/api/v1/admin/skills/${skillId}`).expect(200);

    // Experience date validation (endDate < startDate -> 422)
    const badExp = await agent
      .post("/api/v1/admin/experiences")
      .send({
        companyName: "Acme Corp",
        position: "Engineer",
        startDate: "2024-01-01",
        endDate: "2023-01-01",
        isCurrent: false,
      })
      .expect(422);
    assertStrictEnvelope(badExp.body, false);

    const expRes = await agent
      .post("/api/v1/admin/experiences")
      .send({
        companyName: "Acme Corp",
        position: "Senior Engineer",
        startDate: "2023-01-01",
        isCurrent: true,
      })
      .expect(201);
    const expId = expRes.body.data.experience._id;
    const pubExp = await request(app).get("/api/v1/experiences").expect(200);
    assert.equal(pubExp.body.data.experiences.length, 1);
    await agent.delete(`/api/v1/admin/experiences/${expId}`).expect(200);

    // Services
    const svcRes = await agent
      .post("/api/v1/admin/services")
      .send({
        title: "API Architecture",
        description: "Designing scalable Express and MongoDB REST APIs.",
        isEnabled: true,
      })
      .expect(201);
    const svcId = svcRes.body.data.service._id;
    const pubSvc = await request(app).get("/api/v1/services").expect(200);
    assert.equal(pubSvc.body.data.services.length, 1);
    await agent.delete(`/api/v1/admin/services/${svcId}`).expect(200);

    // Testimonials (unapproved hidden from public)
    const unapproved = await agent
      .post("/api/v1/admin/testimonials")
      .send({
        clientName: "Hidden Client",
        review: "Great engineering work and clean delivery.",
        isApproved: false,
        isPublished: false,
      })
      .expect(201);
    const testId = unapproved.body.data.testimonial._id;

    const pubTest1 = await request(app).get("/api/v1/testimonials").expect(200);
    assert.equal(pubTest1.body.data.testimonials.length, 0);

    await agent
      .patch(`/api/v1/admin/testimonials/${testId}`)
      .send({ isApproved: true, isPublished: true })
      .expect(200);
    const pubTest2 = await request(app).get("/api/v1/testimonials").expect(200);
    assert.equal(pubTest2.body.data.testimonials.length, 1);
    await agent.delete(`/api/v1/admin/testimonials/${testId}`).expect(200);
  });

  it("Rejects spoofed file signatures on /api/v1/admin/media/upload", async () => {
    const fakePngBuffer = Buffer.from("not-really-a-png-file");
    const uploadRes = await agent
      .post("/api/v1/admin/media/upload")
      .attach("file", fakePngBuffer, {
        filename: "spoofed.png",
        contentType: "image/png",
      })
      .expect(400);
    assertStrictEnvelope(uploadRes.body, false);
    assert.match(uploadRes.body.message, /does not match/i);
  });

  it("Public contact form validates, ignores honeypot, stores message, and admin manages it", async () => {
    // Honeypot submission should return 201 without storing
    const spamRes = await request(app)
      .post("/api/v1/contact")
      .send({
        name: "Spam Bot",
        email: "bot@spam.com",
        subject: "Buy links now",
        message: "Automated spam message content here.",
        website: "https://spam.example.com",
      })
      .expect(201);
    assertStrictEnvelope(spamRes.body, true);
    assert.equal(spamRes.body.data, null);

    const contactRes = await request(app)
      .post("/api/v1/contact")
      .send({
        name: "Jane Client",
        email: "jane@client.com",
        subject: "Need a Next.js Web App",
        projectType: "Full Stack",
        projectBudget: "$5k-$10k",
        message: "We are looking to build a new SaaS dashboard in Q2.",
      })
      .expect(201);
    assertStrictEnvelope(contactRes.body, true);
    const messageId = contactRes.body.data.submission.id;

    const listRes = await agent.get("/api/v1/admin/messages").expect(200);
    assertStrictEnvelope(listRes.body, true);
    assert.equal(listRes.body.data.messages.length, 1);

    const patchRes = await agent
      .patch(`/api/v1/admin/messages/${messageId}`)
      .send({ isRead: true })
      .expect(200);
    assert.equal(patchRes.body.data.message.isRead, true);

    await agent.delete(`/api/v1/admin/messages/${messageId}`).expect(200);
  });

  it("GET /api/v1/portfolio and /api/v1/admin/dashboard return expected shapes", async () => {
    const portRes = await request(app).get("/api/v1/portfolio").expect(200);
    assertStrictEnvelope(portRes.body, true);
    assert.equal(portRes.body.data.profile.fullName, "Alex Mercer");

    const dashRes = await agent.get("/api/v1/admin/dashboard").expect(200);
    assertStrictEnvelope(dashRes.body, true);
    assert.ok("counts" in dashRes.body.data);
    assert.ok(Array.isArray(dashRes.body.data.recentMessages));
  });

  it("PATCH /api/v1/admin/auth/change-password updates password and clears session", async () => {
    const changeRes = await agent
      .patch("/api/v1/admin/auth/change-password")
      .send({
        currentPassword: "StrongPassword123!",
        newPassword: "NewStrongPassword456!",
      })
      .expect(200);
    assertStrictEnvelope(changeRes.body, true);

    // Old session should now be invalid
    await agent.get("/api/v1/admin/auth/me").expect(401);

    // Login with new password succeeds
    const relogin = await agent
      .post("/api/v1/admin/auth/login")
      .send({
        email: "testadmin@example.com",
        password: "NewStrongPassword456!",
      })
      .expect(200);
    assertStrictEnvelope(relogin.body, true);
  });

  it("POST /api/v1/admin/auth/logout clears session", async () => {
    const logoutRes = await agent.post("/api/v1/admin/auth/logout").expect(200);
    assertStrictEnvelope(logoutRes.body, true);

    const meRes = await agent.get("/api/v1/admin/auth/me").expect(401);
    assertStrictEnvelope(meRes.body, false);
  });
});
