import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (value) =>
  (value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/portfolio_platform",
  JWT_SECRET: process.env.JWT_SECRET || "dev_jwt_secret_change_in_production_32c",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ||
    "dev_jwt_refresh_secret_change_in_prod_32c",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "15m",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || "",
  FRONTEND_URLS: parseOrigins(process.env.FRONTEND_URL || "http://localhost:3000"),
  ADMIN_URLS: parseOrigins(process.env.ADMIN_URL || "http://localhost:3001"),
  REVALIDATE_SECRET: process.env.REVALIDATE_SECRET || "",
  STORAGE_PROVIDER: (process.env.STORAGE_PROVIDER || "auto").toLowerCase(),
  LOCAL_UPLOAD_DIR: process.env.LOCAL_UPLOAD_DIR || "uploads",
  BACKEND_PUBLIC_URL:
    process.env.BACKEND_PUBLIC_URL ||
    `http://localhost:${Number(process.env.PORT) || 5000}`,
  MIGRATION_MAX_ATTEMPTS: Number(process.env.MIGRATION_MAX_ATTEMPTS) || 5,
  MIGRATION_BATCH_SIZE: Number(process.env.MIGRATION_BATCH_SIZE) || 5,
  MIGRATION_CONCURRENCY: Number(process.env.MIGRATION_CONCURRENCY) || 2,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
  SEED_ADMIN_NAME: process.env.SEED_ADMIN_NAME || "Portfolio Admin",
  SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL || "admin@example.com",
  SEED_ADMIN_PASSWORD:
    process.env.SEED_ADMIN_PASSWORD || "ChangeThisStrongPassword123!",
});

export const validateEnv = () => {
  if (env.NODE_ENV === "production") {
    const required = ["MONGODB_URI", "JWT_SECRET", "JWT_REFRESH_SECRET"];
    for (const key of required) {
      if (!process.env[key]) {
        throw new Error(`Missing required environment variable: ${key}`);
      }
    }
  }
};
