import { env } from "./env.js";
import { AppError } from "../utils/AppError.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";

export const getAllowedOrigins = () =>
  Array.from(new Set([...env.FRONTEND_URLS, ...env.ADMIN_URLS]));

export const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header (e.g., server-side Next.js fetches, curl, health checks)
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigins = getAllowedOrigins();
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new AppError(HTTP_STATUS.FORBIDDEN, "Origin not allowed by CORS policy")
    );
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};
