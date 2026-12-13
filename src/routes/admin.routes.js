import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import * as contentController from "../controllers/content.controller.js";
import * as mediaController from "../controllers/media.controller.js";
import * as portfolioController from "../controllers/portfolio.controller.js";
import * as projectController from "../controllers/project.controller.js";
import {
  requireAdmin,
  verifyCsrfOrigin,
} from "../middlewares/auth.middleware.js";
import { authLimiter } from "../middlewares/rateLimiter.middleware.js";
import { uploadSingleFile } from "../middlewares/upload.middleware.js";
import {
  validate,
  validateObjectId,
} from "../middlewares/validate.middleware.js";
import {
  changePasswordSchema,
  loginSchema,
} from "../validators/auth.validator.js";
import {
  createExperienceSchema,
  createServiceSchema,
  createSkillSchema,
  createTestimonialSchema,
  updateExperienceSchema,
  updateMessageSchema,
  updateServiceSchema,
  updateSkillSchema,
  updateTestimonialSchema,
} from "../validators/content.validator.js";
import {
  updateProfileSchema,
  updateSettingsSchema,
} from "../validators/portfolio.validator.js";
import {
  createProjectSchema,
  updateProjectSchema,
} from "../validators/project.validator.js";

const router = Router();

router.use(verifyCsrfOrigin);

// Publicly accessible auth endpoints (rate-limited)
router.post(
  "/auth/login",
  authLimiter,
  validate(loginSchema),
  authController.login
);
router.post("/auth/refresh", authLimiter, authController.refresh);

// All routes below require valid admin JWT cookie
router.use(requireAdmin);

router.post("/auth/logout", authController.logout);
router.get("/auth/me", authController.me);
router.patch(
  "/auth/change-password",
  validate(changePasswordSchema),
  authController.changePassword
);

// Dashboard
router.get("/dashboard", portfolioController.getDashboard);

// Profile & Settings
router.get("/profile", portfolioController.getProfile);
router.patch(
  "/profile",
  validate(updateProfileSchema),
  portfolioController.updateProfile
);
router.get("/settings", portfolioController.getSettings);
router.patch(
  "/settings",
  validate(updateSettingsSchema),
  portfolioController.updateSettings
);

// Projects
router.get("/projects", projectController.getAdminProjects);
router.post(
  "/projects",
  validate(createProjectSchema),
  projectController.createProject
);
router.get(
  "/projects/:id",
  validateObjectId(),
  projectController.getAdminProjectById
);
router.patch(
  "/projects/:id",
  validateObjectId(),
  validate(updateProjectSchema),
  projectController.updateProject
);
router.delete(
  "/projects/:id",
  validateObjectId(),
  projectController.deleteProject
);

// Skills
router.get("/skills", contentController.getAdminSkills);
router.post(
  "/skills",
  validate(createSkillSchema),
  contentController.createSkill
);
router.patch(
  "/skills/:id",
  validateObjectId(),
  validate(updateSkillSchema),
  contentController.updateSkill
);
router.delete(
  "/skills/:id",
  validateObjectId(),
  contentController.deleteSkill
);

// Experiences
router.get("/experiences", contentController.getExperiences);
router.post(
  "/experiences",
  validate(createExperienceSchema),
  contentController.createExperience
);
router.patch(
  "/experiences/:id",
  validateObjectId(),
  validate(updateExperienceSchema),
  contentController.updateExperience
);
router.delete(
  "/experiences/:id",
  validateObjectId(),
  contentController.deleteExperience
);

// Services
router.get("/services", contentController.getAdminServices);
router.post(
  "/services",
  validate(createServiceSchema),
  contentController.createService
);
router.patch(
  "/services/:id",
  validateObjectId(),
  validate(updateServiceSchema),
  contentController.updateService
);
router.delete(
  "/services/:id",
  validateObjectId(),
  contentController.deleteService
);

// Testimonials
router.get("/testimonials", contentController.getAdminTestimonials);
router.post(
  "/testimonials",
  validate(createTestimonialSchema),
  contentController.createTestimonial
);
router.patch(
  "/testimonials/:id",
  validateObjectId(),
  validate(updateTestimonialSchema),
  contentController.updateTestimonial
);
router.delete(
  "/testimonials/:id",
  validateObjectId(),
  contentController.deleteTestimonial
);

// Contact Messages
router.get("/messages", contentController.getAdminMessages);
router.get(
  "/messages/:id",
  validateObjectId(),
  contentController.getAdminMessageById
);
router.patch(
  "/messages/:id",
  validateObjectId(),
  validate(updateMessageSchema),
  contentController.updateAdminMessage
);
router.delete(
  "/messages/:id",
  validateObjectId(),
  contentController.deleteAdminMessage
);

// Media
router.get("/media", mediaController.getMediaList);
router.get("/media/stats", mediaController.getMediaStats);
router.post("/media/upload", uploadSingleFile, mediaController.uploadMedia);
router.post("/media/migrate", mediaController.startMigration);
router.post("/media/retry", mediaController.retryMigration);
router.post("/media/cleanup", mediaController.cleanupOrphans);
router.delete("/media/:id", validateObjectId(), mediaController.deleteMedia);

export default router;
