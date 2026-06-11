/**
 * Google OAuth Configuration
 * ───────────────────────────
 * Passport.js Google OAuth 2.0 strategy setup
 * Requires: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET in .env
 */

const { env } = require("./env");

function configureGoogleOAuth(passport) {
  const GoogleStrategy = require("passport-google-oauth20").Strategy;

  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.GOOGLE_CALLBACK_URL || "http://localhost:5000/api/auth/google/callback",
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const User = require("../models/User");

          const email = profile.emails?.[0]?.value;
          const photo = profile.photos?.[0]?.value || "";

          // 1. Returning Google user — just refresh last login.
          let user = await User.findOne({ googleId: profile.id });
          if (user) {
            user.lastLoginAt = new Date();
            await user.save({ validateBeforeSave: false });
            return done(null, user);
          }

          // 2. An email/password account already uses this email → link Google
          //    to it so the two sign-in methods share one account.
          const existingEmail = email ? await User.findOne({ email }) : null;
          if (existingEmail) {
            existingEmail.googleId = profile.id;
            if (!existingEmail.avatar?.url && photo) {
              existingEmail.avatar = { url: photo, publicId: "" };
            }
            existingEmail.lastLoginAt = new Date();
            await existingEmail.save({ validateBeforeSave: false });
            return done(null, existingEmail);
          }

          // 3. Brand-new account. No phone/password yet — the user adds a phone
          //    right after login via the complete-profile step. avatar is stored
          //    in the { url, publicId } shape the schema expects.
          const newUser = await User.create({
            name: profile.displayName || profile.name?.givenName || "Google User",
            email,
            googleId: profile.id,
            avatar: { url: photo, publicId: "" },
            role: "user",
            city: "",
            address: "",
            isEmailVerified: true, // Google verifies the email for us
            lastLoginAt: new Date(),
          });

          return done(null, newUser);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  // Serialize user to session
  passport.serializeUser((user, done) => {
    done(null, user._id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id, done) => {
    try {
      const User = require("../models/User");
      const user = await User.findById(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });
}

module.exports = { configureGoogleOAuth };
