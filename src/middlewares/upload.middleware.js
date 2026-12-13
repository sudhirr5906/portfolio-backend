import multer from "multer";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { AppError } from "../utils/AppError.js";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
  "image/x-icon",
]);

const ALLOWED_DOCUMENT_MIME_TYPES = new Set(["application/pdf"]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB max; images checked further in service

const fileFilter = (_req, file, cb) => {
  if (
    ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype) ||
    ALLOWED_DOCUMENT_MIME_TYPES.has(file.mimetype)
  ) {
    return cb(null, true);
  }
  return cb(
    new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "Unsupported file type. Allowed: JPEG, PNG, WebP, AVIF, SVG, ICO, PDF"
    )
  );
};

export const uploadSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter,
}).single("file");
