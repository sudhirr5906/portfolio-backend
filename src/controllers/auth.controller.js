import { COOKIE_NAMES } from "../constants/enums.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as authService from "../services/auth.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCookieOptions } from "../utils/jwt.js";

const ACCESS_COOKIE_MAX_AGE = 15 * 60 * 1000; // 15m
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7d

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie(
    COOKIE_NAMES.ACCESS_TOKEN,
    accessToken,
    getCookieOptions(ACCESS_COOKIE_MAX_AGE)
  );
  res.cookie(
    COOKIE_NAMES.REFRESH_TOKEN,
    refreshToken,
    getCookieOptions(REFRESH_COOKIE_MAX_AGE)
  );
};

const clearAuthCookies = (res) => {
  const clearOpts = getCookieOptions();
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, clearOpts);
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, clearOpts);
};

export const login = asyncHandler(async (req, res) => {
  const { admin, accessToken, refreshToken } = await authService.loginAdmin(
    req.body
  );
  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(res, HTTP_STATUS.OK, { admin }, "Login successful");
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
  const { admin, accessToken, refreshToken } =
    await authService.refreshAdminSession(token);
  setAuthCookies(res, accessToken, refreshToken);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { admin },
    "Session refreshed successfully"
  );
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutAdmin(req.admin?.id);
  clearAuthCookies(res);
  return sendSuccess(res, HTTP_STATUS.OK, null, "Logged out successfully");
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { admin: req.admin },
    "Admin session verified"
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changeAdminPassword(req.admin.id, req.body);
  clearAuthCookies(res);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    null,
    "Password changed successfully. Please sign in again."
  );
});
