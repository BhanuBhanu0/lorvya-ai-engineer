import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import type { RequestHandler } from "express";

import {
  requireAuth,
  type AuthenticatedRequest,
} from "../auth/authMiddleware";
import { getUserWorkspace } from "./workspaceManager";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

const BLOCKED_EXTENSIONS = new Set([
  ".exe", ".dll", ".bat", ".cmd", ".com", ".msi",
  ".ps1", ".psm1", ".scr", ".vbs",
  ".jar", ".app", ".dmg", ".iso", ".sys", ".reg",
  ".pem", ".key", ".p12", ".pfx",
]);

const storage = multer.memoryStorage();

const parseUploads = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
    fields: 0,
    parts: MAX_FILES,
  },
  fileFilter: (_req, file, callback) => {
    const basename = path.basename(file.originalname.replace(/\\/g, "/"));
    const lowerName = basename.toLowerCase();
    const extension = path.extname(lowerName);

    if (
      lowerName === ".env" ||
      lowerName.startsWith(".env.") ||
      BLOCKED_EXTENSIONS.has(extension)
    ) {
      callback(new Error("This file type is not allowed."));
      return;
    }

    callback(null, true);
  },
}).array("files", MAX_FILES);

function safeFilename(originalName: string): string {
  const basename = path.basename(originalName.replace(/\\/g, "/"));
  const cleaned = basename
    .normalize("NFKC")
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();

  if (
    !cleaned ||
    cleaned === "." ||
    cleaned === ".." ||
    cleaned.length > 120 ||
    /^[. ]+$/.test(cleaned)
  ) {
    throw new Error("Invalid filename.");
  }

  return cleaned;
}

const uploadMiddleware: RequestHandler = (req, res, next) => {
  parseUploads(req, res, (error) => {
    if (error) {
      const message =
        error instanceof multer.MulterError
          ? error.code === "LIMIT_FILE_SIZE"
            ? "Each file must be 5 MB or smaller."
            : error.code === "LIMIT_FILE_COUNT"
              ? "You can upload at most 10 files at a time."
              : "The upload limits were exceeded."
          : error instanceof Error
            ? error.message
            : "Upload failed.";

      res.status(400).json({
        success: false,
        error: message,
      });
      return;
    }

    next();
  });
};

export const uploadHandler = [
  requireAuth,
  uploadMiddleware,
  (async (req: AuthenticatedRequest, res) => {
    const createdPaths: string[] = [];

    try {
      if (!req.userId) {
        return res.status(401).json({
          success: false,
          error: "Authentication required.",
        });
      }

      const files = req.files;

      if (!Array.isArray(files) || files.length === 0) {
        return res.status(400).json({
          success: false,
          error: "Select at least one file to upload.",
        });
      }

      const workspace = path.resolve(getUserWorkspace(req.userId));
      const names: string[] = [];
      const destinations: string[] = [];
      const reservedNames = new Set<string>();

      for (const file of files) {
        const originalName = safeFilename(file.originalname);
        const extension = path.extname(originalName);
        const baseName = originalName.slice(0, originalName.length - extension.length);

        let candidate = originalName;
        let counter = 2;

        while (true) {
          const destination = path.resolve(workspace, candidate);
          const key = candidate.toLowerCase();

          if (path.dirname(destination) !== workspace) {
            throw new Error("Invalid filename.");
          }

          let existingEntry = false;

          try {
            const entry = fs.lstatSync(destination);
            if (entry.isSymbolicLink()) {
              throw new Error("Upload destination is a symbolic link.");
            }
            existingEntry = true;
          } catch (error) {
            if (
              error instanceof Error &&
              error.message === "Upload destination is a symbolic link."
            ) {
              throw error;
            }

            if (
              !(error instanceof Error) ||
              !("code" in error) ||
              error.code !== "ENOENT"
            ) {
              throw error;
            }
          }

          if (!reservedNames.has(key) && !existingEntry) {
            reservedNames.add(key);
            names.push(candidate);
            destinations.push(destination);
            break;
          }

          candidate = `${baseName} (${counter})${extension}`;
          counter++;
        }
      }

      for (let i = 0; i < files.length; i++) {
        // Exclusive creation prevents overwriting an existing file.
        fs.writeFileSync(destinations[i], files[i].buffer, { flag: "wx" });
        createdPaths.push(destinations[i]);
      }

      return res.status(201).json({
        success: true,
        files: names,
      });
    } catch (error) {
      // Roll back only files created by this request.
      for (const createdPath of createdPaths) {
        try {
          fs.unlinkSync(createdPath);
        } catch {
          // Preserve the original failure; do not delete unrelated files.
        }
      }

      console.error(
        "File upload failed:",
        error instanceof Error ? error.message : "Unknown error.",
      );

      const statusCode =
        error instanceof Error &&
        error.message === "Upload destination is a symbolic link."
          ? 400
          : 500;

      return res.status(statusCode).json({
        success: false,
        error:
          statusCode === 400
            ? "Upload destination is not allowed."
            : "The files could not be uploaded.",
      });
    }
  }) as RequestHandler,
];
