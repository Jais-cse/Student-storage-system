import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client, S3_BUCKET } from "../config/aws.js";

/**
 * Upload a file buffer directly (from multer memoryStorage).
 * @param {Buffer} fileBuffer
 * @param {string} key  - S3 object key, e.g. "userId/uuid-filename.pdf"
 * @param {string} mimeType
 */
export async function uploadFile(fileBuffer, key, mimeType) {
  const cmd = new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: key,
    Body: fileBuffer,
    ContentType: mimeType,
  });
  await s3Client.send(cmd);
  return key;
}

/**
 * Generate a short-lived presigned URL so the browser downloads
 * the file directly from S3 without routing through the server.
 * @param {string} key
 * @param {number} expiresInSeconds  default 5 min
 */
export async function getDownloadUrl(key, expiresInSeconds = 300) {
  const cmd = new GetObjectCommand({ Bucket: S3_BUCKET, Key: key });
  return getSignedUrl(s3Client, cmd, { expiresIn: expiresInSeconds });
}

/**
 * Permanently delete an object from S3.
 * @param {string} key
 */
export async function deleteFile(key) {
  const cmd = new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key });
  await s3Client.send(cmd);
}
