import { z } from "zod";
import {
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
} from "../constants/enums.js";
import { mediaRefSchema, optionalUrl } from "./common.js";

const galleryItemSchema = z.object({
  url: z.string().trim().min(1, "Image URL is required"),
  publicId: z.string().trim().optional().default(""),
  alt: z.string().trim().optional().default(""),
  caption: z.string().trim().optional().default(""),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  slug: z.string().trim().max(180).optional(),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters")
    .max(400),
  overview: z.string().trim().optional().default(""),
  detailedDescription: z.string().trim().optional().default(""),
  objectives: z.array(z.string().trim()).max(50).optional().default([]),
  problemStatement: z.string().trim().optional().default(""),
  solution: z.string().trim().optional().default(""),
  features: z.array(z.string().trim()).max(50).optional().default([]),
  challenges: z.array(z.string().trim()).max(50).optional().default([]),
  solutionsImplemented: z.array(z.string().trim()).max(50).optional().default([]),
  results: z.array(z.string().trim()).max(50).optional().default([]),
  category: z.enum(PROJECT_CATEGORIES).default("fullstack"),
  projectType: z.string().trim().max(80).optional().default("Full Stack Application"),
  technologies: z.array(z.string().trim()).max(50).optional().default([]),
  thumbnail: mediaRefSchema,
  gallery: z.array(galleryItemSchema).max(30).optional().default([]),
  liveUrl: optionalUrl,
  githubUrl: optionalUrl,
  featured: z.boolean().optional().default(false),
  status: z.enum(PROJECT_STATUSES).optional().default("draft"),
  displayOrder: z.number().int().min(0).optional().default(0),
  seo: z
    .object({
      metaTitle: z.string().trim().optional().default(""),
      metaDescription: z.string().trim().optional().default(""),
    })
    .optional(),
});

export const updateProjectSchema = createProjectSchema.partial();
