import mongoose from "mongoose";
import { SKILL_CATEGORIES } from "../constants/enums.js";

const skillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Skill name is required"],
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: SKILL_CATEGORIES,
      required: true,
      default: "frontend",
      index: true,
    },
    icon: {
      type: String,
      trim: true,
      default: "code",
    },
    proficiency: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    showProficiency: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    isEnabled: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

skillSchema.index({ isEnabled: 1, category: 1, displayOrder: 1 });

export const Skill = mongoose.model("Skill", skillSchema);
