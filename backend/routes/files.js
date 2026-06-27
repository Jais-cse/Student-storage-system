import express from "express";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import { verifyToken } from "../middleware/verifyToken.js";
import { uploadFile, getDownloadUrl, deleteFile } from "../services/s3Service.js";
import {
  saveFileMetadata,
  listUserFiles,
  deleteFileMetadata,
} from "../services/dynamoService.js";

const router = express.Router();

// Store uploads in memory (buffer) before streaming to S3
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
});

// ─── GET /api/files ───────────────────────────────────────────────────────────
// List all files belonging to the authenticated user
router.get("/", verifyToken, async (req, res, next) => {
  try {
    const files = await listUserFiles(req.user.userId);
    res.json(files);
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/files/upload ───────────────────────────────────────────────────
// Upload a file: save to S3 then record metadata in DynamoDB
router.post("/upload", verifyToken, upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file provided" });
    }

    const { originalname, buffer, mimetype, size } = req.file;
    const fileId = uuidv4();
    const s3Key = `${req.user.userId}/${fileId}-${originalname}`;

    await uploadFile(buffer, s3Key, mimetype);

    const metadata = await saveFileMetadata({
      fileId,
      userId: req.user.userId,
      filename: originalname,
      size,
      mimeType: mimetype,
    });

    res.status(201).json(metadata);
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/files/download/:fileId ─────────────────────────────────────────
// Returns a short-lived presigned S3 URL for direct browser download
router.get("/download/:fileId", verifyToken, async (req, res, next) => {
  try {
    const files = await listUserFiles(req.user.userId);
    const file = files.find((f) => f.fileId === req.params.fileId);

    if (!file) {
      return res.status(404).json({ error: "File not found" });
    }

    const url = await getDownloadUrl(file.s3Key);
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/files/:fileId ────────────────────────────────────────────────
// Delete file from S3 and remove its metadata from DynamoDB
router.delete("/:fileId", verifyToken, async (req, res, next) => {
  try {
    const files = await listUserFiles(req.user.userId);
    const file = files.find((f) => f.fileId === req.params.fileId);

    if (!file) {
      return res.status(404).json({ error: "File not found" });
    }

    await deleteFile(file.s3Key);
    await deleteFileMetadata(req.user.userId, req.params.fileId);

    res.json({ message: "File deleted successfully" });
  } catch (err) {
    next(err);
  }
});

export default router;
