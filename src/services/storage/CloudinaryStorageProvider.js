import fs from "node:fs";
import { cloudinary, isCloudinaryConfigured } from "../../config/cloudinary.js";
import { sanitizeFolder } from "./LocalStorageProvider.js";

const uploadBufferToCloudinary = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      return resolve(result);
    });
    stream.end(buffer);
  });

const uploadFilePathToCloudinary = (filePath, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      return resolve(result);
    });
    fs.createReadStream(filePath).pipe(stream);
  });

export const CloudinaryStorageProvider = {
  name: "cloudinary",

  isAvailable() {
    return isCloudinaryConfigured();
  },

  async upload(file, { folder = "portfolio" } = {}) {
    const safeFolder = sanitizeFolder(folder);
    const isPdf = file.mimetype === "application/pdf";
    const resourceType = isPdf ? "raw" : "image";

    const result = file.buffer
      ? await uploadBufferToCloudinary(file.buffer, {
          folder: safeFolder,
          resource_type: resourceType,
        })
      : await uploadFilePathToCloudinary(file.localPath, {
          folder: safeFolder,
          resource_type: resourceType,
        });

    return {
      storageProvider: "cloudinary",
      storageKey: result.public_id,
      storedFileName: result.public_id.split("/").pop() || "",
      localPath: "",
      cloudUrl: result.secure_url,
      publicUrl: result.secure_url,
      format: result.format || (isPdf ? "pdf" : ""),
      bytes: result.bytes || file.size || 0,
      width: result.width || null,
      height: result.height || null,
    };
  },

  async verifyUrl(url) {
    if (!url) return false;
    try {
      const res = await fetch(url, { method: "HEAD" });
      return res.ok;
    } catch {
      return false;
    }
  },

  async delete(storageKey, resourceType = "image") {
    if (!storageKey || !this.isAvailable()) return;
    await cloudinary.uploader.destroy(storageKey, {
      resource_type: resourceType || "image",
    });
  },
};
