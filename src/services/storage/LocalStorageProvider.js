import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.js";

export const getLocalUploadRoot = () =>
  path.resolve(process.cwd(), env.LOCAL_UPLOAD_DIR);

export const sanitizeFolder = (folder = "portfolio") => {
  const cleaned = String(folder)
    .replace(/\\/g, "/")
    .split("/")
    .map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("/");
  return cleaned || "portfolio";
};

const EXTENSION_MAP = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/svg+xml": ".svg",
  "image/x-icon": ".ico",
  "application/pdf": ".pdf",
};

export const LocalStorageProvider = {
  name: "local",

  async upload(file, { folder = "portfolio" } = {}) {
    const safeFolder = sanitizeFolder(folder);
    const ext =
      EXTENSION_MAP[file.mimetype] ||
      path.extname(file.originalname || "").toLowerCase() ||
      ".bin";
    const storedFileName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    const targetDir = path.join(getLocalUploadRoot(), safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const localPath = path.join(targetDir, storedFileName);
    await fs.writeFile(localPath, file.buffer);

    const storageKey = `${safeFolder}/${storedFileName}`;
    const baseUrl = env.BACKEND_PUBLIC_URL.replace(/\/+$/, "");
    const publicUrl = `${baseUrl}/uploads/${storageKey}`;

    return {
      storageProvider: "local",
      storageKey,
      storedFileName,
      localPath,
      cloudUrl: "",
      publicUrl,
      format: ext.replace(".", ""),
      bytes: file.size || file.buffer.length,
      width: null,
      height: null,
    };
  },

  async delete(localPath) {
    if (!localPath) return;
    try {
      await fs.unlink(localPath);
    } catch (err) {
      if (err?.code !== "ENOENT") throw err;
    }
  },

  async exists(localPath) {
    if (!localPath) return false;
    try {
      await fs.access(localPath);
      return true;
    } catch {
      return false;
    }
  },
};
