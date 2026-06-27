import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import fileRoutes from "./routes/files.js";
import authRoutes from "./routes/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Security & logging middleware ────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || "*" }));
app.use(morgan("combined")); // HTTP request logs
app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);

// ─── Health check (used by ALB target group on AWS) ───────────────────────────
app.get("/health", (_, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

// ─── Central error handler (must be last) ─────────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`   AWS Region  : ${process.env.AWS_REGION}`);
  console.log(`   S3 Bucket   : ${process.env.S3_BUCKET_NAME}`);
  console.log(`   DynamoDB    : ${process.env.DYNAMO_TABLE_NAME}`);
  console.log(`   Cognito Pool: ${process.env.COGNITO_USER_POOL_ID}`);
});
