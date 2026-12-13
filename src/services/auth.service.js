import bcrypt from "bcryptjs";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Admin } from "../models/Admin.model.js";
import { AppError } from "../utils/AppError.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";

const issueTokens = async (admin) => {
  const payload = { sub: admin._id.toString(), email: admin.email, role: admin.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  const salt = await bcrypt.genSalt(10);
  admin.refreshTokenHash = await bcrypt.hash(refreshToken, salt);
  admin.lastLoginAt = new Date();
  await admin.save();

  return { accessToken, refreshToken };
};

export const loginAdmin = async ({ email, password }) => {
  const admin = await Admin.findOne({ email }).select("+password +refreshTokenHash");
  if (!admin || !admin.isActive) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Invalid email or password");
  }

  const isValid = await admin.comparePassword(password);
  if (!isValid) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Invalid email or password");
  }

  const tokens = await issueTokens(admin);

  return {
    admin: {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
    ...tokens,
  };
};

export const refreshAdminSession = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Refresh token is required");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      "Invalid or expired refresh token"
    );
  }

  const admin = await Admin.findById(decoded.sub).select("+refreshTokenHash");
  if (!admin || !admin.refreshTokenHash) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Session is no longer valid");
  }

  const isMatch = await bcrypt.compare(refreshToken, admin.refreshTokenHash);
  if (!isMatch) {
    admin.refreshTokenHash = null;
    await admin.save();
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, "Refresh token mismatch");
  }

  const tokens = await issueTokens(admin);
  return {
    admin: {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
    ...tokens,
  };
};

export const logoutAdmin = async (adminId) => {
  if (adminId) {
    await Admin.findByIdAndUpdate(adminId, { refreshTokenHash: null });
  }
};

export const changeAdminPassword = async (
  adminId,
  { currentPassword, newPassword }
) => {
  const admin = await Admin.findById(adminId).select("+password");
  if (!admin) {
    throw new AppError(HTTP_STATUS.NOT_FOUND, "Admin account not found");
  }

  const isValid = await admin.comparePassword(currentPassword);
  if (!isValid) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      "Current password is incorrect"
    );
  }

  admin.password = newPassword;
  admin.refreshTokenHash = null;
  await admin.save();
};
