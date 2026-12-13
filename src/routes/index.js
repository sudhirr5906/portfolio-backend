import { Router } from "express";
import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import adminRoutes from "./admin.routes.js";
import publicRoutes from "./public.routes.js";

const router = Router();

router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    const start = process.hrtime.bigint();
    let isDbConnected = mongoose.connection.readyState === 1;

    if (isDbConnected && mongoose.connection.db) {
      try {
        await mongoose.connection.db.admin().ping();
      } catch {
        isDbConnected = false;
      }
    }

    const responseTimeMs =
      Math.round((Number(process.hrtime.bigint() - start) / 1_000_000) * 100) /
      100;

    const payload = {
      status: isDbConnected ? "healthy" : "degraded",
      database: isDbConnected ? "connected" : "disconnected",
      uptimeSeconds: Math.floor(process.uptime()),
      responseTimeMs,
    };

    if (!isDbConnected) {
      return sendError(
        res,
        503,
        "Service degraded: database disconnected",
        payload
      );
    }

    return sendSuccess(res, HTTP_STATUS.OK, payload, "API is running");
  })
);

router.use("/", publicRoutes);
router.use("/admin", adminRoutes);

export default router;
