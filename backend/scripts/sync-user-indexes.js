/**
 * One-time index reconciliation for the User collection.
 * ──────────────────────────────────────────────────────
 * After making `phone` sparse (so Google users with no phone yet don't collide
 * on the old non-sparse unique index) and adding the `googleId` index, the live
 * collection still carries the OLD index definitions. Mongoose won't change an
 * existing index automatically, so run this once to bring them in line.
 *
 *   node scripts/sync-user-indexes.js
 *
 * Safe + idempotent: syncIndexes() drops indexes not in the schema and creates
 * the ones that are, matching the current User model exactly.
 */

require("dotenv").config();
const mongoose = require("mongoose");
const { env } = require("../src/config/env");
const User = require("../src/models/User");

(async () => {
  try {
    await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB_NAME });
    console.log(`Connected to ${env.MONGODB_DB_NAME}. Reconciling User indexes…`);

    const before = await User.collection.indexes();
    console.log("  before:", before.map((i) => i.name).join(", "));

    await User.syncIndexes();

    const after = await User.collection.indexes();
    console.log("  after: ", after.map((i) => i.name).join(", "));

    const phoneIdx = after.find((i) => i.key && i.key.phone === 1);
    console.log(`  phone index sparse = ${phoneIdx ? Boolean(phoneIdx.sparse) : "n/a"}`);
    console.log("✅ Done.");
  } catch (err) {
    console.error("❌ Failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
})();
