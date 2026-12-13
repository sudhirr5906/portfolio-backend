import { env } from "../config/env.js";

/**
 * Lightweight structured HTTP request logger.
 * Skips verbose logging during automated test runs.
 */
export const requestLogger = (req, res, next) => {
  if (env.NODE_ENV === "test") {
    return next();
  }

  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const entry = {
      level: res.statusCode >= 500 ? "error" : "info",
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    };
    console.log(JSON.stringify(entry));
  });

  next();
};
