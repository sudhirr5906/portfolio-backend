import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as mediaService from "../services/media.service.js";
import * as migrationService from "../services/migration.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const uploadMedia = asyncHandler(async (req, res) => {
  const folder = req.body?.folder || "portfolio";
  const altText = req.body?.altText || "";
  const media = await mediaService.uploadMediaFile(req.file, {
    folder,
    altText,
  });
  return sendSuccess(
    res,
    HTTP_STATUS.CREATED,
    { media },
    "File uploaded successfully"
  );
});

export const getMediaList = asyncHandler(async (req, res) => {
  const data = await mediaService.listMediaFiles(req.query);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    data,
    "Media files fetched successfully"
  );
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const force = req.query.force === "true";
  await mediaService.deleteMediaFile(req.params.id, { force });
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    null,
    "Media file deleted successfully"
  );
});

export const getMediaStats = asyncHandler(async (_req, res) => {
  const stats = await migrationService.getStorageStats();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { stats },
    "Media storage statistics fetched successfully"
  );
});

export const startMigration = asyncHandler(async (_req, res) => {
  const result = await migrationService.startBackgroundMigration();
  return sendSuccess(res, HTTP_STATUS.OK, result, result.message);
});

export const retryMigration = asyncHandler(async (_req, res) => {
  const result = await migrationService.retryFailedMigrations();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    result,
    "Failed migrations queued for retry"
  );
});

export const cleanupOrphans = asyncHandler(async (_req, res) => {
  const result = await migrationService.cleanupOrphanedLocalFiles();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    result,
    "Orphaned local files cleanup completed"
  );
});
