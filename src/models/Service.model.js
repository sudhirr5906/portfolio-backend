import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Service title is required"],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    icon: {
      type: String,
      trim: true,
      default: "layers",
    },
    description: {
      type: String,
      required: [true, "Service description is required"],
      trim: true,
      maxlength: 600,
    },
    benefits: {
      type: [String],
      default: [],
    },
    ctaText: {
      type: String,
      trim: true,
      default: "Discuss Your Project",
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

serviceSchema.index({ isEnabled: 1, displayOrder: 1 });

export const Service = mongoose.model("Service", serviceSchema);
