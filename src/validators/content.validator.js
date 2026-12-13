import { z } from "zod";
import { EMPLOYMENT_TYPES, SKILL_CATEGORIES } from "../constants/enums.js";
import { mediaRefSchema, optionalUrl } from "./common.js";

export const createSkillSchema = z.object({
  name: z.string().trim().min(1, "Skill name is required").max(80),
  category: z.enum(SKILL_CATEGORIES).default("frontend"),
  icon: z.string().trim().optional().default("code"),
  proficiency: z.number().min(0).max(100).nullable().optional().default(null),
  showProficiency: z.boolean().optional().default(false),
  displayOrder: z.number().int().min(0).optional().default(0),
  isEnabled: z.boolean().optional().default(true),
});

export const updateSkillSchema = createSkillSchema.partial();

const experienceBaseSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(120),
  position: z.string().trim().min(1, "Position is required").max(120),
  employmentType: z.enum(EMPLOYMENT_TYPES).default("full-time"),
  startDate: z.coerce.date({ required_error: "Start date is required" }),
  endDate: z.coerce.date().nullable().optional().default(null),
  isCurrent: z.boolean().optional().default(false),
  location: z.string().trim().optional().default(""),
  companyUrl: optionalUrl,
  responsibilities: z.array(z.string().trim()).max(50).optional().default([]),
  technologies: z.array(z.string().trim()).max(50).optional().default([]),
  displayOrder: z.number().int().min(0).optional().default(0),
});

const validateExperienceDates = (data, ctx) => {
  if (!data.isCurrent && data.startDate && data.endDate && data.endDate < data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["endDate"],
      message: "End date must be on or after start date",
    });
  }
};

export const createExperienceSchema = experienceBaseSchema
  .superRefine(validateExperienceDates)
  .transform((data) => (data.isCurrent ? { ...data, endDate: null } : data));

export const updateExperienceSchema = experienceBaseSchema
  .partial()
  .superRefine(validateExperienceDates)
  .transform((data) => (data.isCurrent ? { ...data, endDate: null } : data));

export const createServiceSchema = z.object({
  title: z.string().trim().min(2, "Service title is required").max(120),
  slug: z.string().trim().optional(),
  icon: z.string().trim().optional().default("layers"),
  description: z.string().trim().min(10, "Description is required").max(600),
  benefits: z.array(z.string().trim()).max(30).optional().default([]),
  ctaText: z.string().trim().optional().default("Discuss Your Project"),
  displayOrder: z.number().int().min(0).optional().default(0),
  isEnabled: z.boolean().optional().default(true),
});

export const updateServiceSchema = createServiceSchema.partial();

export const createTestimonialSchema = z.object({
  clientName: z.string().trim().min(2, "Client name is required").max(100),
  clientDesignation: z.string().trim().max(120).optional().default(""),
  companyName: z.string().trim().max(120).optional().default(""),
  avatar: mediaRefSchema,
  review: z.string().trim().min(10, "Review is required").max(1200),
  rating: z.number().int().min(1).max(5).optional().default(5),
  isApproved: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(false),
  displayOrder: z.number().int().min(0).optional().default(0),
});

export const updateTestimonialSchema = createTestimonialSchema.partial();

export const updateMessageSchema = z.object({
  isRead: z.boolean(),
});
