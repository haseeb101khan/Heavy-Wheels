/**
 * Google OAuth Controller
 * ──────────────────────
 * Handles Google OAuth login flow and token generation
 */

const { signAccessToken, signRefreshToken, setRefreshCookie, hashToken } = require("../utils/jwt");
const { AppError } = require("../middleware/error.middleware");

/**
 * POST /api/auth/google/callback
 * After Google redirects back with authorization code
 * Exchange for tokens and return user data
 */
async function googleCallback(req, res, next) {
  try {
    if (!req.user) {
      return next(new AppError("Google authentication failed", 401));
    }

    const user = req.user;

    // Generate tokens
    const accessToken = signAccessToken({ id: user._id, role: user.role });
    const refreshToken = signRefreshToken({ id: user._id });

    // Store hashed refresh token
    user.refreshToken = hashToken(refreshToken);
    await user.save({ validateBeforeSave: false });

    // Set refresh token cookie
    setRefreshCookie(res, refreshToken);

    // Redirect to frontend with tokens
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    res.redirect(
      `${frontendUrl}/auth/google-callback?accessToken=${accessToken}&userId=${user._id}`
    );
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/google/user
 * Get current logged-in Google user details
 */
async function getGoogleUser(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authenticated",
      });
    }

    res.status(200).json({
      success: true,
      message: "User data retrieved",
      data: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,
        role: req.user.role,
        googleId: req.user.googleId,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  googleCallback,
  getGoogleUser,
};
