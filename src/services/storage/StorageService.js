import { env } from "../../config/env.js";
import { CloudinaryStorageProvider } from "./CloudinaryStorageProvider.js";
import { LocalStorageProvider } from "./LocalStorageProvider.js";

export const resolveActiveProvider = (cloudProvider = CloudinaryStorageProvider) => {
  if (env.STORAGE_PROVIDER === "local") {
    return LocalStorageProvider;
  }
  if (env.STORAGE_PROVIDER === "cloudinary") {
    return cloudProvider.isAvailable() ? cloudProvider : LocalStorageProvider;
  }
  // "auto": use cloud if configured, otherwise seamlessly fall back to local
  return cloudProvider.isAvailable() ? cloudProvider : LocalStorageProvider;
};

export const uploadWithFallback = async (
  file,
  options = {},
  cloudProvider = CloudinaryStorageProvider
) => {
  const provider = resolveActiveProvider(cloudProvider);

  if (provider.name === "cloudinary") {
    try {
      return await provider.upload(file, options);
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          message: "Cloud upload failed, falling back to local storage",
          reason: err instanceof Error ? err.message : String(err),
        })
      );
      return LocalStorageProvider.upload(file, options);
    }
  }

  return LocalStorageProvider.upload(file, options);
};
