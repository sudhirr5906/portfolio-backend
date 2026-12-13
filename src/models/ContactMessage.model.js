import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: 200,
    },
    projectType: {
      type: String,
      trim: true,
      default: "General Inquiry",
      maxlength: 80,
    },
    projectBudget: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      maxlength: 5000,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    ipHash: {
      type: String,
      default: "",
      select: false,
    },
  },
  { timestamps: true }
);

contactMessageSchema.index({ isRead: 1, createdAt: -1 });

export const ContactMessage = mongoose.model(
  "ContactMessage",
  contactMessageSchema
);
