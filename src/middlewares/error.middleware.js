import multer from "multer";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { AppError } from "../utils/AppError.js";
import { sendError } from "../utils/apiResponse.js";

export const notFoundHandler = (_req, _res, next) => {
  next(new AppError(HTTP_STATUS.NOT_FOUND, "Resource not found"));
};

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.data);
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size exceeds the 10MB limit"
        : err.message;
    return sendError(res, HTTP_STATUS.BAD_REQUEST, message);
  }

  if (err?.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return sendError(
      res,
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      "Validation failed",
      { errors }
    );
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return sendError(
      res,
      HTTP_STATUS.CONFLICT,
      `Duplicate value for ${field}`
    );
  }

  if (err?.name === "CastError") {
    return sendError(res, HTTP_STATUS.BAD_REQUEST, "Invalid identifier format");
  }

  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return sendError(
      res,
      HTTP_STATUS.UNAUTHORIZED,
      "Invalid or expired authentication token"
    );
  }

  if (env.NODE_ENV !== "test") {
    console.error(
      JSON.stringify({
        level: "error",
        message: err?.message || "Unhandled error",
        ...(env.NODE_ENV !== "production" ? { stack: err?.stack } : {}),
      })
    );
  }

  return sendError(
    res,
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    "Internal server error"
  );
};
