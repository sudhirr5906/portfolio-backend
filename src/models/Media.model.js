import mongoose from "mongoose";

export const MIGRATION_STATUSES = Object.freeze([
  "LOCAL",
  "PENDING",
  "MIGRATING",
  "MIGRATED",
  "FAILED",
]);

const mediaSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    publicId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    originalName: {
      type: String,
      trim: true,
      default: "",
    },
    storedFileName: {
      type: String,
      trim: true,
      default: "",
    },
    mimeType: {
      type: String,
      trim: true,
      default: "",
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    fileType: {
      type: String,
      enum: ["image", "document"],
      default: "image",
    },
    resourceType: {
      type: String,
      enum: ["image", "raw"],
      default: "image",
    },
    storageProvider: {
      type: String,
      enum: ["local", "cloudinary"],
      default: "local",
      index: true,
    },
    storageKey: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    localPath: {
      type: String,
      trim: true,
      default: "",
    },
    cloudUrl: {
      type: String,
      trim: true,
      default: "",
    },
    publicUrl: {
      type: String,
      trim: true,
      default: "",
    },
    migrationStatus: {
      type: String,
      enum: MIGRATION_STATUSES,
      default: "LOCAL",
      index: true,
    },
    migrationAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastMigrationError: {
      type: String,
      trim: true,
      default: "",
    },
    migratedAt: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    format: {
      type: String,
      trim: true,
      default: "",
    },
    bytes: {
      type: Number,
      default: 0,
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    folder: {
      type: String,
      trim: true,
      default: "portfolio",
    },
    altText: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

mediaSchema.index({ isDeleted: 1, migrationStatus: 1, createdAt: -1 });

export const Media = mongoose.model("Media", mediaSchema);
