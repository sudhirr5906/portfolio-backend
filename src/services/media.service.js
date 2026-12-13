import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  buildPaginationMeta,
  parsePagination,
} from "../helpers/queryHelper.js";
import { Media } from "../models/Media.model.js";
import { Profile } from "../models/Profile.model.js";
import { Project } from "../models/Project.model.js";
import { SiteSettings } from "../models/SiteSettings.model.js";
import { Testimonial } from "../models/Testimonial.model.js";
import { AppError } from "../utils/AppError.js";
import { CloudinaryStorageProvider } from "./storage/CloudinaryStorageProvider.js";
import { LocalStorageProvider } from "./storage/LocalStorageProvider.js";
import { uploadWithFallback } from "./storage/StorageService.js";

const hasValidSignature = (buffer, mimetype) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;

  switch (mimetype) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/webp":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "image/avif":
      return (
        buffer.length >= 12 &&
        buffer.subarray(4, 8).toString("ascii") === "ftyp"
      );
    case "image/x-icon":
      return (
        buffer[0] === 0x00 &&
        buffer[1] === 0x00 &&
        buffer[2] === 0x01 &&
        buffer[3] === 0x00
      );
    case "image/svg+xml": {
      const head = buffer
        .subarray(0, 256)
        .toString("utf8")
        .trimStart()
        .toLowerCase();
      return head.startsWith("<svg") || head.startsWith("<?xml");
    }
    case "application/pdf":
      return buffer.subarray(0, 4).toString("ascii") === "%PDF";
    default:
      return false;
  }
};

export const findMediaReferences = async ({ publicId, url }) => {
  const matchKeys = [publicId, url].filter(Boolean);
  if (matchKeys.length === 0) return [];

  const [inProfile, inSettings, inProjects, inTestimonials] = await Promise.all([
    Profile.exists({
      $or: [
        { "avatar.publicId": { $in: matchKeys } },
        { "avatar.url": { $in: matchKeys } },
        { "resume.publicId": { $in: matchKeys } },
        { "resume.url": { $in: matchKeys } },
      ],
    }),
    SiteSettings.exists({
      $or: [
        { "logo.publicId": { $in: matchKeys } },
        { "logo.url": { $in: matchKeys } },
        { "favicon.publicId": { $in: matchKeys } },
        { "favicon.url": { $in: matchKeys } },
        { "seo.ogImage": { $in: matchKeys } },
      ],
    }),
    Project.exists({
      $or: [
        { "thumbnail.publicId": { $in: matchKeys } },
        { "thumbnail.url": { $in: matchKeys } },
        { "gallery.publicId": { $in: matchKeys } },
        { "gallery.url": { $in: matchKeys } },
      ],
    }),
    Testimonial.exists({
      $or: [
        { "avatar.publicId": { $in: matchKeys } },
        { "avatar.url": { $in: matchKeys } },
      ],
    }),
  ]);

  const refs = [];
  if (inProfile) refs.push("Profile");
  if (inSettings) refs.push("SiteSettings");
  if (inProjects) refs.push("Project");
  if (inTestimonials) refs.push("Testimonial");
  return refs;
};

export const uploadMediaFile = async (
  file,
  { folder = "portfolio", altText = "" } = {},
  cloudProvider = CloudinaryStorageProvider
) => {
  if (!file) {
    throw new AppError(HTTP_STATUS.BAD_REQUEST, "No file provided");
  }

  if (!hasValidSignature(file.buffer, file.mimetype)) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "File content does not match its declared type"
    );
  }

  const isPdf = file.mimetype === "application/pdf";
  const maxImageBytes = 5 * 1024 * 1024;
  if (!isPdf && file.size > maxImageBytes) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "Image file size must not exceed 5MB"
    );
  }

  const stored = await uploadWithFallback(file, { folder }, cloudProvider);
  const isCloud = stored.storageProvider === "cloudinary";

  const mediaDoc = await Media.create({
    url: stored.publicUrl,
    publicId: stored.storageKey,
    originalName: file.originalname,
    storedFileName: stored.storedFileName,
    mimeType: file.mimetype,
    fileSize: stored.bytes || file.size,
    fileType: isPdf ? "document" : "image",
    resourceType: isPdf ? "raw" : "image",
    storageProvider: stored.storageProvider,
    storageKey: stored.storageKey,
    localPath: stored.localPath,
    cloudUrl: stored.cloudUrl,
    publicUrl: stored.publicUrl,
    migrationStatus: isCloud ? "MIGRATED" : "LOCAL",
    migratedAt: isCloud ? new Date() : null,
    format: stored.format,
    bytes: stored.bytes || file.size,
    width: stored.width,
    height: stored.height,
    folder,
    altText,
  });

  return mediaDoc;
};

export const listMediaFiles = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = { isDeleted: { $ne: true } };
  if (query.resourceType) {
    filter.resourceType = query.resourceType;
  }
  if (query.storageProvider) {
    filter.storageProvider = query.storageProvider;
  }
  if (query.migrationStatus) {
    filter.migrationStatus = query.migrationStatus;
  }

  const [media, totalRecords] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Media.countDocuments(filter),
  ]);

  return {
    media,
    pagination: buildPaginationMeta({ page, limit, totalRecords }),
  };
};

export const deleteMediaFile = async (
  id,
  { force = false } = {},
  cloudProvider = CloudinaryStorageProvider
) => {
  const media = await Media.findOne({ _id: id, isDeleted: { $ne: true } });
  if (!media) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Media file not found");
  }

  if (!force) {
    const references = await findMediaReferences({
      publicId: media.publicId,
      url: media.publicUrl || media.url,
    });
    if (references.length > 0) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        `Media is currently referenced by: ${references.join(", ")}. Pass ?force=true to delete anyway.`
      );
    }
  }

  if (media.storageProvider === "cloudinary" && media.publicId) {
    await cloudProvider.delete(media.publicId, media.resourceType || "image");
  }

  if (media.localPath) {
    await LocalStorageProvider.delete(media.localPath);
  }

  media.isDeleted = true;
  await media.save();
  await media.deleteOne();

  return { id: media._id.toString() };
};
