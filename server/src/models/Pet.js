/**
 * Pet profile, always owned by exactly one user.
 * Age is stored as an (estimated) birth date and exposed as years + months.
 * The photo stores only the storage `key`; its URL is derived by the storage driver,
 * so switching to cloud storage later does not require migrating URLs.
 */
import mongoose from 'mongoose';
import { storage } from '../services/storage/index.js';
import { ageFromBirthDate } from '../utils/age.js';

export const PET_TYPES = ['dog', 'cat'];
export const PET_GENDERS = ['male', 'female', 'unknown'];
export const NEUTER_STATUS = ['yes', 'no', 'unknown'];
export const ACTIVITY_LEVELS = ['low', 'normal', 'active', 'working'];

const petSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    type: { type: String, enum: PET_TYPES, required: true },
    breed: { type: String, trim: true, maxlength: 60, default: '' },
    // Linked breed profile (set from the breed picker, a detection, or matched from the breed text)
    breedSlug: { type: String, default: null },
    gender: { type: String, enum: PET_GENDERS, default: 'unknown' },
    neutered: { type: String, enum: NEUTER_STATUS, default: 'unknown' },
    activityLevel: { type: String, enum: ACTIVITY_LEVELS, default: 'normal' },
    birthDate: { type: Date, default: null }, // estimated from the age the user entered
    weightKg: { type: Number, min: 0.1, max: 150, default: null },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    photo: {
      key: { type: String, default: null },
    },
  },
  { timestamps: true }
);

// Fast "my pets, newest first" queries
petSchema.index({ owner: 1, createdAt: -1 });

/** Shape sent to the client. */
petSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    type: this.type,
    breed: this.breed,
    breedSlug: this.breedSlug,
    gender: this.gender,
    neutered: this.neutered,
    activityLevel: this.activityLevel,
    age: ageFromBirthDate(this.birthDate), // { years, months, totalMonths } or null
    weightKg: this.weightKg,
    notes: this.notes,
    photoUrl: storage.urlFor(this.photo?.key),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Pet = mongoose.model('Pet', petSchema);
