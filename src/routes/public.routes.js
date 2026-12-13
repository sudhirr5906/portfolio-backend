import { Router } from "express";
import * as contentController from "../controllers/content.controller.js";
import * as portfolioController from "../controllers/portfolio.controller.js";
import * as projectController from "../controllers/project.controller.js";
import { contactLimiter } from "../middlewares/rateLimiter.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { contactSchema } from "../validators/portfolio.validator.js";

const router = Router();

router.get("/portfolio", portfolioController.getPortfolio);
router.get("/profile", portfolioController.getProfile);
router.get("/settings", portfolioController.getSettings);

router.get("/skills", contentController.getPublicSkills);
router.get("/projects", projectController.getPublicProjects);
router.get("/projects/:slug", projectController.getPublicProjectBySlug);
router.get("/experiences", contentController.getExperiences);
router.get("/services", contentController.getPublicServices);
router.get("/testimonials", contentController.getPublicTestimonials);

router.post(
  "/contact",
  contactLimiter,
  validate(contactSchema),
  contentController.submitContact
);

export default router;
