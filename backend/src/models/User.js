/**
 * User account. `role` is 'user' (pet owner, the default) or 'admin' (Admin Panel access,
 * report NFR-11). Admin routes check it with middleware/requireRole.js.
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

export const USER_ROLES = ['user', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    role: { type: String, enum: USER_ROLES, default: 'user', index: true },
    // Never returned by queries unless explicitly requested with .select('+passwordHash')
    passwordHash: { type: String, required: true, select: false },
    // Email verification ("soft": unverified users can use the app and see a reminder banner).
    // Only a SHA-256 hash of the emailed link's token is stored; the link expires after 24 hours.
    emailVerified: { type: Boolean, default: false },
    emailVerifyTokenHash: { type: String, select: false, index: { sparse: true } },
    emailVerifyExpires: { type: Date, select: false },
    emailVerifySentAt: { type: Date, select: false },
    // Display settings chosen on the Settings page (null until the user changes something)
    preferences: {
      appearance: {
        accent: { type: String, match: /^#[0-9a-f]{6}$/i },
        theme: { type: String, enum: ['light', 'dark', 'darker', 'accent-dark', 'accent-light', 'system'] },
        tintEnabled: Boolean,
        tint: { type: Number, min: 0, max: 100 },
        fontSize: { type: String, enum: ['small', 'normal', 'large'] },
        reduceMotion: Boolean,
      },
    },
  },
  { timestamps: true }
);

/** Hash a plain-text password. */
userSchema.statics.hashPassword = function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
};

/** Compare a plain-text password with this user's stored hash. */
userSchema.methods.verifyPassword = function verifyPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

const APPEARANCE_FIELDS = ['accent', 'theme', 'tintEnabled', 'tint', 'fontSize', 'reduceMotion'];
/** Saved appearance as a plain object, or null if the user never changed it. */
function publicAppearance(a) {
  if (!a?.theme) return null;
  return Object.fromEntries(APPEARANCE_FIELDS.map((k) => [k, a[k]]));
}

/** Public, safe representation sent to the client. */
userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role || 'user',
    emailVerified: !!this.emailVerified,
    createdAt: this.createdAt,
    preferences: { appearance: publicAppearance(this.preferences?.appearance) },
  };
};

export const User = mongoose.model('User', userSchema);
