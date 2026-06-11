/**
 * Google OAuth Routes
 * ──────────────────
 * GET  /api/auth/google           → Start OAuth flow
 * GET  /api/auth/google/callback  → OAuth callback from Google
 * GET  /api/auth/google/user      → Get current user (after login)
 */

const express = require("express");
const passport = require("passport");
const { googleCallback, getGoogleUser } = require("../controllers/google-auth.controller");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

/**
 * Initiate Google OAuth login
 * Redirects user to Google consent screen
 */
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    accessType: "offline",
    prompt: "consent", // Force consent screen every time for testing
  })
);

/**
 * Google OAuth callback
 * Google redirects here with authorization code
 * Passport exchanges it for user profile, we generate JWT
 */
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login?error=google_auth_failed" }),
  googleCallback
);

/**
 * Get current Google user (if authenticated via Google)
 */
router.get("/google/user", protect, getGoogleUser);

module.exports = router;
