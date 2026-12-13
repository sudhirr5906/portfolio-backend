import mongoose from "mongoose";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "../constants/enums.js";

const imageItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: "" },
    alt: { type: String, trim: true, default: "" },
    caption: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: [true, "Project slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      required: [true, "Short description is required"],
      trim: true,
      maxlength: 400,
    },
    overview: {
      type: String,
      trim: true,
      default: "",
    },
    detailedDescription: {
      type: String,
      trim: true,
      default: "",
    },
    objectives: {
      type: [String],
      default: [],
    },
    problemStatement: {
      type: String,
      trim: true,
      default: "",
    },
    solution: {
      type: String,
      trim: true,
      default: "",
    },
    features: {
      type: [String],
      default: [],
    },
    challenges: {
      type: [String],
      default: [],
    },
    solutionsImplemented: {
      type: [String],
      default: [],
    },
    results: {
      type: [String],
      default: [],
    },
    category: {
      type: String,
      enum: PROJECT_CATEGORIES,
      required: true,
      default: "fullstack",
      index: true,
    },
    projectType: {
      type: String,
      trim: true,
      default: "Full Stack Application",
      maxlength: 80,
    },
    technologies: {
      type: [String],
      default: [],
    },
    thumbnail: {
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
      alt: { type: String, trim: true, default: "" },
    },
    gallery: {
      type: [imageItemSchema],
      default: [],
    },
    liveUrl: {
      type: String,
      trim: true,
      default: "",
    },
    githubUrl: {
      type: String,
      trim: true,
      default: "",
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: "draft",
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    seo: {
      metaTitle: { type: String, trim: true, default: "" },
      metaDescription: { type: String, trim: true, default: "" },
    },
  },
  { timestamps: true }
);

projectSchema.index({ status: 1, featured: -1, displayOrder: 1, createdAt: -1 });

export const Project = mongoose.model("Project", projectSchema);
