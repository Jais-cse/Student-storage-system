import express from "express";
// Auth is handled by AWS Cognito Hosted UI / Amplify JS on the frontend.
// This route exists for token verification and returning user profile info.
import { verifyToken } from "../middleware/verifyToken.js";

const router = express.Router();

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
// Returns the current user's profile decoded from their JWT
router.get("/me", verifyToken, (req, res) => {
  res.json({
    userId: req.user.userId,
    email: req.user.email,
  });
});

export default router;
