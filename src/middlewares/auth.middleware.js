import { COOKIE_NAMES } from "../constants/enums.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Admin } from "../models/Admin.model.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { getAllowedOrigins } from "../config/cors.js";

export const requireAdmin = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN];
  if (!token) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Authentication required");
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      "Invalid or expired authentication token"
    );
  }

  const admin = await Admin.findById(decoded.sub).lean();
  if (!admin || !admin.isActive) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Admin account not found or inactive");
  }

  req.admin = {
    id: admin._id.toString(),
    email: admin.email,
    name: admin.name,
    role: admin.role,
  };
  next();
});

export const verifyCsrfOrigin = (req, _res, next) => {
  const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
  if (safeMethods.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  const referer = req.get("referer");
  const allowed = getAllowedOrigins();

  if (origin) {
    if (!allowed.includes(origin)) {
      return next(
        new AppError(HTTP_STATUS.FORBIDDEN, "CSRF origin verification failed")
      );
    }
    return next();
  }

  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (!allowed.includes(refererOrigin)) {
        return next(
          new AppError(
            HTTP_STATUS.FORBIDDEN,
            "CSRF referer verification failed"
          )
        );
      }
    } catch {
      return next(
        new AppError(HTTP_STATUS.FORBIDDEN, "Invalid referer header")
      );
    }
  }

  return next();
};
