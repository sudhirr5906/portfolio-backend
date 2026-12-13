import { z } from "zod";

export const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http or https URL" }
  )
  .optional()
  .default("");

export const mediaRefSchema = z
  .object({
    url: z.string().trim().optional().default(""),
    publicId: z.string().trim().optional().default(""),
    alt: z.string().trim().optional().default(""),
  })
  .optional();

export const socialLinksSchema = z
  .object({
    github: optionalUrl,
    linkedin: optionalUrl,
    twitter: optionalUrl,
    website: optionalUrl,
    youtube: optionalUrl,
    dribbble: optionalUrl,
  })
  .optional();
