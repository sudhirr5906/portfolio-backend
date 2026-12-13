import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as portfolioService from "../services/portfolio.service.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getPortfolio = asyncHandler(async (_req, res) => {
  const portfolio = await portfolioService.getAggregatedPortfolio();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    portfolio,
    "Portfolio data fetched successfully"
  );
});

export const getProfile = asyncHandler(async (_req, res) => {
  const profile = await portfolioService.getProfile();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { profile },
    "Profile fetched successfully"
  );
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await portfolioService.upsertProfile(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { profile },
    "Profile updated successfully"
  );
});

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await portfolioService.getSiteSettings();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { settings },
    "Site settings fetched successfully"
  );
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await portfolioService.upsertSiteSettings(req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    { settings },
    "Site settings updated successfully"
  );
});

export const getDashboard = asyncHandler(async (_req, res) => {
  const dashboard = await portfolioService.getDashboardSummary();
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    dashboard,
    "Dashboard summary fetched successfully"
  );
});
