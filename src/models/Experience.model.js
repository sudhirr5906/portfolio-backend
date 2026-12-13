import mongoose from "mongoose";
import { EMPLOYMENT_TYPES } from "../constants/enums.js";

const experienceSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: 120,
    },
    position: {
      type: String,
      required: [true, "Position is required"],
      trim: true,
      maxlength: 120,
    },
    employmentType: {
      type: String,
      enum: EMPLOYMENT_TYPES,
      default: "full-time",
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
      default: null,
    },
    isCurrent: {
      type: Boolean,
      default: false,
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    companyUrl: {
      type: String,
      trim: true,
      default: "",
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    technologies: {
      type: [String],
      default: [],
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  { timestamps: true }
);

experienceSchema.index({ displayOrder: 1, startDate: -1 });

export const Experience = mongoose.model("Experience", experienceSchema);
