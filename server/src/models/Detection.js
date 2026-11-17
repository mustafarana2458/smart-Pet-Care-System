/**
 * One breed-detection result in a user's history.
 * Rejected photos (not a cat/dog) are never stored.
 */
import mongoose from 'mongoose';
import { storage } from '../services/storage/index.js';
import { PET_TYPES } from './Pet.js';

const predictionSchema = new mongoose.Schema(
  { breed: { type: String, required: true }, confidence: { type: Number, required: true } },
  { _id: false }
);

const detectionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    image: { key: { type: String, required: true } },
    species: { type: String, enum: PET_TYPES, required: true },
    breed: { type: String, required: true },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    top3: { type: [predictionSchema], default: [] },
    lowConfidence: { type: Boolean, default: false },
    // Which models produced the result (for reproducibility in the report)
    models: { gate: String, catBreeds: String },
    inferenceMs: { type: Number },
    // Pet created from / updated with this result (cleared automatically if that pet is deleted)
    pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', default: null },
  },
  { timestamps: true }
);

detectionSchema.index({ owner: 1, createdAt: -1 });

detectionSchema.methods.toPublicJSON = function toPublicJSON() {
  // `pet` may be populated ({ _id, name }) or just an id
  const pet = this.pet && this.pet.name ? { id: this.pet._id.toString(), name: this.pet.name } : null;
  return {
    id: this._id.toString(),
    imageUrl: storage.urlFor(this.image?.key),
    species: this.species,
    breed: this.breed,
    confidence: this.confidence,
    top3: this.top3.map(({ breed, confidence }) => ({ breed, confidence })),
    lowConfidence: this.lowConfidence,
    pet,
    createdAt: this.createdAt,
  };
};

export const Detection = mongoose.model('Detection', detectionSchema);
