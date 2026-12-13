import { z } from "zod";
import {
  AVAILABILITY_STATUSES,
  THEME_PREFERENCES,
} from "../constants/enums.js";
import { mediaRefSchema, optionalUrl, socialLinksSchema } from "./common.js";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().trim().email("Valid email is required").max(160),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .max(200),
  projectType: z.string().trim().max(80).optional().default("General Inquiry"),
  projectBudget: z.string().trim().max(80).optional().default(""),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(5000),
  website: z.string().optional().default(""), // honeypot field
});

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    headline: z.string().trim().min(2).max(200),
    rotatingTitles: z.array(z.string().trim()).max(20).default([]),
    shortBio: z.string().trim().min(10).max(600),
    aboutTitle: z.string().trim(),
    aboutDescription: z.string().trim(),
    developmentApproach: z.string().trim(),
    technicalInterests: z.array(z.string().trim()).max(30).default([]),
    careerObjectives: z.string().trim(),
    avatar: mediaRefSchema,
    resume: z
      .object({
        url: z.string().trim().optional().default(""),
        publicId: z.string().trim().optional().default(""),
        fileName: z.string().trim().optional().default(""),
      })
      .optional(),
    email: z.string().trim().email("Valid email is required").or(z.literal("")),
    phone: z.string().trim(),
    location: z.string().trim(),
    availabilityStatus: z.enum(AVAILABILITY_STATUSES),
    availabilityText: z.string().trim(),
    stats: z
      .object({
        yearsOfExperience: z.number().min(0).default(0),
        projectsCompleted: z.number().min(0).default(0),
        technologiesCount: z.number().min(0).default(0),
        happyClients: z.number().min(0).default(0),
      })
      .optional(),
    socialLinks: socialLinksSchema,
    seo: z
      .object({
        title: z.string().trim().optional().default(""),
        description: z.string().trim().optional().default(""),
        keywords: z.array(z.string().trim()).max(30).optional().default([]),
        ogImage: optionalUrl,
      })
      .optional(),
  })
  .partial();

export const updateSettingsSchema = z
  .object({
    siteTitle: z.string().trim().min(2).max(120),
    siteDescription: z.string().trim().max(400),
    logo: mediaRefSchema,
    favicon: z
      .object({
        url: z.string().trim().optional().default(""),
        publicId: z.string().trim().optional().default(""),
      })
      .optional(),
    defaultTheme: z.enum(THEME_PREFERENCES),
    footerText: z.string().trim().max(300),
    copyrightText: z.string().trim().max(200),
    availabilityStatus: z.enum(AVAILABILITY_STATUSES),
    contactEmail: z
      .string()
      .trim()
      .email("Valid email is required")
      .or(z.literal("")),
    contactPhone: z.string().trim(),
    location: z.string().trim(),
    resumeUrl: optionalUrl,
    socialLinks: socialLinksSchema,
    seo: z
      .object({
        metaTitle: z.string().trim().optional().default(""),
        metaDescription: z.string().trim().optional().default(""),
        ogImage: optionalUrl,
        twitterHandle: z.string().trim().optional().default(""),
      })
      .optional(),
  })
  .partial();
