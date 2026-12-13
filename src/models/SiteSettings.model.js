import mongoose from "mongoose";
import { AVAILABILITY_STATUSES, THEME_PREFERENCES } from "../constants/enums.js";

const siteSettingsSchema = new mongoose.Schema(
  {
    siteTitle: {
      type: String,
      required: true,
      trim: true,
      default: "Developer Portfolio",
    },
    siteDescription: {
      type: String,
      trim: true,
      default: "Full Stack Developer Portfolio Platform",
    },
    logo: {
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
      alt: { type: String, trim: true, default: "" },
    },
    favicon: {
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
    },
    defaultTheme: {
      type: String,
      enum: THEME_PREFERENCES,
      default: "dark",
    },
    footerText: {
      type: String,
      trim: true,
      default: "Built with Next.js, Express, and MongoDB.",
    },
    copyrightText: {
      type: String,
      trim: true,
      default: "All rights reserved.",
    },
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: "available",
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    contactPhone: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    resumeUrl: {
      type: String,
      trim: true,
      default: "",
    },
    socialLinks: {
      github: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      twitter: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
      youtube: { type: String, trim: true, default: "" },
      dribbble: { type: String, trim: true, default: "" },
    },
    seo: {
      metaTitle: { type: String, trim: true, default: "" },
      metaDescription: { type: String, trim: true, default: "" },
      ogImage: { type: String, trim: true, default: "" },
      twitterHandle: { type: String, trim: true, default: "" },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model("SiteSettings", siteSettingsSchema);
