/**
 * User Routes
 * GET    /api/users/profile         → get profile
 * PUT    /api/users/profile         → update profile
 * GET    /api/users/saved           → get saved ads
 * POST   /api/users/saved/:vehicleId→ save ad
 * DELETE /api/users/saved/:vehicleId→ unsave ad
 * PUT    /api/users/password        → change password
 */

const express  = require("express");
const { body } = require("express-validator");
const {
  getProfile, updateProfile, completeProfile, getSavedAds,
  saveAd, unsaveAd, changePassword, getUserPublicProfile,
} = require("../controllers/user.controller");
const { protect, optionalAuth } = require("../middleware/auth.middleware");
const { handleSingleUpload }    = require("../middleware/upload.middleware");

const router = express.Router();

const updateProfileValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 60 }).withMessage("Name must be 2–60 characters"),
];

const changePasswordValidation = [
  body("currentPassword")
    .notEmpty().withMessage("Current password is required"),

  body("newPassword")
    .notEmpty().withMessage("New password is required")
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain uppercase, lowercase, and a number"),

  body("confirmPassword")
    .custom((val, { req }) => {
      if (val !== req.body.newPassword) throw new Error("Passwords do not match");
      return true;
    }),
];

// ── Authenticated account routes (specific paths first) ──────
router.get("/profile",               protect, getProfile);
router.put("/profile", protect, handleSingleUpload, updateProfileValidation, updateProfile);
router.put("/complete-profile",      protect, completeProfile);
router.get("/saved",                 protect, getSavedAds);
router.post("/saved/:vehicleId",     protect, saveAd);
router.delete("/saved/:vehicleId",   protect, unsaveAd);
router.put("/password", protect, changePasswordValidation, changePassword);

// ── Public seller profile (keep LAST so "/:id" never shadows the
//    specific routes above). optionalAuth reveals phone to signed-in viewers.
router.get("/:id", optionalAuth, getUserPublicProfile);

module.exports = router;
