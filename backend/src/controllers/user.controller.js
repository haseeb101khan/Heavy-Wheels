/**
 * User Controller
 * ────────────────
 * getProfile    → GET    /api/users/profile
 * updateProfile → PUT    /api/users/profile
 * getSavedAds   → GET    /api/users/saved
 * saveAd        → POST   /api/users/saved/:vehicleId
 * unsaveAd      → DELETE /api/users/saved/:vehicleId
 * changePassword→ PUT    /api/users/password
 */

const mongoose             = require("mongoose");
const { validationResult } = require("express-validator");
const User                 = require("../models/User");
const Vehicle              = require("../models/Vehicle");
const Part                 = require("../models/Part");
const Dealer               = require("../models/Dealer");
const { uploadToCloudinary, deleteFromCloudinary } = require("../config/cloudinary");
const { AppError }         = require("../middleware/error.middleware");
const { env }              = require("../config/env");

// Card fields a listing grid needs — shared by the saved-ads and public-profile
// queries so both return the same shape the frontend cards expect.
const VEHICLE_CARD_FIELDS = "title shortTitle price priceDisplay year city condition make model type images seller createdAt status";
const PART_CARD_FIELDS    = "title price priceDisplay city condition category subcategory make model partType images seller createdAt status";
const PROFILE_LISTING_LIMIT = 24;

const respond = (res, statusCode, data, message = "Success") =>
  res.status(statusCode).json({ success: true, message, data });

// ─────────────────────────────────────────────────────────────
// GET PROFILE
// GET /api/users/profile
// Requires: protect
// ─────────────────────────────────────────────────────────────
async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path:   "savedAds",
        select: "title shortTitle price priceDisplay year city condition make type images createdAt status",
        match:  { status: "active" }, // Only return active saved listings
      });

    if (!user) return next(new AppError("User not found.", 404));

    respond(res, 200, {
      _id:              user._id,
      name:             user.name,
      email:            user.email,
      phone:            user.phone,
      city:             user.city,
      bio:              user.bio,
      address:          user.address,
      role:             user.role,
      avatar:           user.avatar,
      plan:             user.plan,
      isVerifiedSeller: user.isVerifiedSeller,
      isEmailVerified:  user.isEmailVerified,
      isPhoneVerified:  user.isPhoneVerified,
      totalAds:         user.totalAds,
      savedAds:         user.savedAds,
      createdAt:        user.createdAt,
    });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UPDATE PROFILE
// PUT /api/users/profile
// Requires: protect
// ─────────────────────────────────────────────────────────────
async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: "Validation failed",
        errors:  errors.array().map((e) => ({ field: e.path, message: e.msg })),
      });
    }

    // Only allow updating these fields
    const ALLOWED_UPDATES = ["name", "city", "bio", "address"];
    const updates = {};
    ALLOWED_UPDATES.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === "string"
          ? req.body[field].trim()
          : req.body[field];
      }
    });

    // Handle avatar upload if file provided
    if (req.file) {
      // Delete old avatar from Cloudinary if it exists
      const currentUser = await User.findById(req.user._id);
      if (currentUser.avatar?.publicId) {
        await deleteFromCloudinary(currentUser.avatar.publicId).catch(() => {});
      }

      // Upload new avatar
      const result = await uploadToCloudinary(req.file.buffer, {
        folder:         `heavywheels/avatars`,
        transformation: [{ width: 200, height: 200, crop: "fill", gravity: "face" }],
      });

      updates.avatar = {
        url:      result.secure_url,
        publicId: result.public_id,
      };
    }

    if (Object.keys(updates).length === 0) {
      return next(new AppError("No valid fields provided for update.", 400));
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    respond(res, 200, {
      _id:     user._id,
      name:    user.name,
      email:   user.email,
      phone:   user.phone,
      city:    user.city,
      bio:     user.bio,
      address: user.address,
      avatar:  user.avatar,
      role:    user.role,
    }, "Profile updated successfully");

  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// COMPLETE PROFILE (set phone after Google sign-up)
// PUT /api/users/complete-profile
// Requires: protect
// Google never gives us a phone number; this is the forced step that
// captures it so the seller is reachable. Also accepts an optional city.
// ─────────────────────────────────────────────────────────────
const PK_PHONE_RE = /^(\+92|0092|0)?[3][0-9]{9}$/;

async function completeProfile(req, res, next) {
  try {
    const phone = String(req.body.phone || "").trim();

    if (!PK_PHONE_RE.test(phone)) {
      return next(new AppError("Enter a valid Pakistani mobile number (e.g. 03XXXXXXXXX).", 400));
    }

    // Uniqueness — no other account may already own this number.
    const taken = await User.findOne({ phone, _id: { $ne: req.user._id } });
    if (taken) {
      return next(new AppError("This phone number is already registered to another account.", 409));
    }

    const updates = { phone };
    if (typeof req.body.city === "string" && req.body.city.trim()) {
      updates.city = req.body.city.trim();
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    respond(res, 200, {
      _id:    user._id,
      name:   user.name,
      email:  user.email,
      phone:  user.phone,
      city:   user.city,
      role:   user.role,
      avatar: user.avatar,
      plan:   user.plan,
    }, "Profile completed.");
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// GET SAVED ADS
// GET /api/users/saved
// Requires: protect
// ─────────────────────────────────────────────────────────────
async function getSavedAds(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate({
      path:   "savedAds",
      select: "title shortTitle price priceDisplay year city condition make model type images seller createdAt status",
      match:  { status: "active" },
      options:{ sort: { createdAt: -1 } },
    });

    if (!user) return next(new AppError("User not found.", 404));

    // Filter out null values (listings that were deleted)
    const activeSaved = user.savedAds.filter(Boolean);

    respond(res, 200, { saved: activeSaved, count: activeSaved.length });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// SAVE AD (add to favourites)
// POST /api/users/saved/:vehicleId
// Requires: protect
// ─────────────────────────────────────────────────────────────
async function saveAd(req, res, next) {
  try {
    const { vehicleId } = req.params;

    // Check vehicle exists
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return next(new AppError("Listing not found.", 404));

    // Check not already saved
    const user = await User.findById(req.user._id);
    if (user.savedAds.includes(vehicleId)) {
      return respond(res, 200, null, "Already saved");
    }

    // Add to saved
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { savedAds: vehicleId },
    });

    respond(res, 200, null, "Ad saved successfully");
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// UNSAVE AD (remove from favourites)
// DELETE /api/users/saved/:vehicleId
// Requires: protect
// ─────────────────────────────────────────────────────────────
async function unsaveAd(req, res, next) {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { savedAds: req.params.vehicleId },
    });

    res.status(200).json({ success: true, message: "Ad removed from saved", data: null });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// CHANGE PASSWORD
// PUT /api/users/password
// Requires: protect
// ─────────────────────────────────────────────────────────────
async function changePassword(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: "Validation failed",
        errors:  errors.array().map((e) => ({ field: e.path, message: e.msg })),
      });
    }

    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id).select("+password");

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(new AppError("Current password is incorrect.", 400));
    }

    // Update password (pre-save hook will hash it)
    user.password = newPassword;
    await user.save();

    respond(res, 200, null, "Password changed successfully");
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// GET PUBLIC SELLER PROFILE
// GET /api/users/:id
// Public (optionalAuth): phone is included only for signed-in viewers.
// Returns the seller's public info, trust signals, and active listings.
// ─────────────────────────────────────────────────────────────
async function getUserPublicProfile(req, res, next) {
  try {
    const { id } = req.params;

    // Avoid a CastError on a non-ObjectId path; treat it as "not found".
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError("Seller not found.", 404));
    }

    const user = await User.findById(id);
    if (!user || user.isBanned || !user.isActive) {
      return next(new AppError("Seller not found.", 404));
    }

    const profile = user.getPublicProfile();

    // Phone (and the WhatsApp number derived from it) is gated to signed-in
    // viewers — guests see the profile but must log in to get contact details.
    if (!req.user) {
      delete profile.phone;
    }

    // A dealer account links out to its richer dealership page.
    let dealer = null;
    if (user.role === "dealer") {
      const dealerDoc = await Dealer.findOne({ userId: user._id })
        .select("_id businessName isVerified");
      if (dealerDoc) {
        dealer = {
          _id:          dealerDoc._id,
          businessName: dealerDoc.businessName,
          isVerified:   dealerDoc.isVerified,
        };
      }
    }

    // Their active inventory (vehicles + parts), newest first.
    const [listings, parts] = await Promise.all([
      Vehicle.find({ sellerId: user._id, status: "active" })
        .select(VEHICLE_CARD_FIELDS)
        .sort({ createdAt: -1 })
        .limit(PROFILE_LISTING_LIMIT),
      Part.find({ sellerId: user._id, status: "active" })
        .select(PART_CARD_FIELDS)
        .sort({ createdAt: -1 })
        .limit(PROFILE_LISTING_LIMIT),
    ]);

    respond(res, 200, { profile, dealer, listings, parts });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  completeProfile,
  getSavedAds,
  saveAd,
  unsaveAd,
  changePassword,
  getUserPublicProfile,
};
