import mongoose from "mongoose";

const testimonialSchema = new mongoose.Schema(
  {
    clientName: {
      type: String,
      required: [true, "Client name is required"],
      trim: true,
      maxlength: 100,
    },
    clientDesignation: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    companyName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    avatar: {
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
      alt: { type: String, trim: true, default: "" },
    },
    review: {
      type: String,
      required: [true, "Testimonial review is required"],
      trim: true,
      maxlength: 1200,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },
    isApproved: {
      type: Boolean,
      default: false,
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  { timestamps: true }
);

testimonialSchema.index({ isApproved: 1, isPublished: 1, displayOrder: 1 });

export const Testimonial = mongoose.model("Testimonial", testimonialSchema);
