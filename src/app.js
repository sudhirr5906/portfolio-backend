import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors.js";
import { env } from "./config/env.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware.js";
import { requestLogger } from "./middlewares/logger.middleware.js";
import { apiLimiter } from "./middlewares/rateLimiter.middleware.js";
import { sanitizeInput } from "./middlewares/sanitize.middleware.js";
import v1Routes from "./routes/index.js";
import { getLocalUploadRoot } from "./services/storage/LocalStorageProvider.js";

const app = express();

// Trust first proxy when deployed behind reverse proxies (Render, Railway, Nginx, etc.)
if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors(corsOptions));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(sanitizeInput);
app.use(requestLogger);

// Serve local fallback uploads safely (no directory listing, no dotfiles)
app.use(
  "/uploads",
  express.static(getLocalUploadRoot(), {
    dotfiles: "deny",
    index: false,
    maxAge: "7d",
  })
);

app.use("/api/v1", apiLimiter, v1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
