import mongoose from "mongoose";
import { AVAILABILITY_STATUSES } from "../constants/enums.js";

const mediaRefSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, default: "" },
    publicId: { type: String, trim: true, default: "" },
    alt: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const profileSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    headline: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    rotatingTitles: {
      type: [String],
      default: [],
    },
    shortBio: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    aboutTitle: {
      type: String,
      trim: true,
      default: "Engineering scalable products with clarity and craft",
    },
    aboutDescription: {
      type: String,
      trim: true,
      default: "",
    },
    developmentApproach: {
      type: String,
      trim: true,
      default: "",
    },
    technicalInterests: {
      type: [String],
      default: [],
    },
    careerObjectives: {
      type: String,
      trim: true,
      default: "",
    },
    avatar: {
      type: mediaRefSchema,
      default: () => ({}),
    },
    resume: {
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
      fileName: { type: String, trim: true, default: "" },
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: "available",
    },
    availabilityText: {
      type: String,
      trim: true,
      default: "Available for freelance & full-time opportunities",
    },
    stats: {
      yearsOfExperience: { type: Number, default: 0, min: 0 },
      projectsCompleted: { type: Number, default: 0, min: 0 },
      technologiesCount: { type: Number, default: 0, min: 0 },
      happyClients: { type: Number, default: 0, min: 0 },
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
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
      keywords: { type: [String], default: [] },
      ogImage: { type: String, trim: true, default: "" },
    },
  },
  { timestamps: true }
);

export const Profile = mongoose.model("Profile", profileSchema);
