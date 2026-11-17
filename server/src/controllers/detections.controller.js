/**
 * AI breed detection: run a detection, list/delete history, and turn a result into a
 * new pet profile or apply it to an existing pet. Everything is scoped to the signed-in user.
 */
import mongoose from 'mongoose';
import { Detection } from '../models/Detection.js';
import { Pet } from '../models/Pet.js';
import { predictBreed, aiStatus } from '../services/aiClient.js';
import { storage, safeRemove } from '../services/storage/index.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { toPetFields } from './pets.controller.js';
import { findBreedProfile } from '../services/breedMatch.js';

const DETECTION_FOLDER = 'detections';
const PET_FOLDER = 'pets';
const MAX_PAGE_SIZE = 50;

async function findOwnDetection(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Detection not found.');
  const detection = await Detection.findOne({ _id: id, owner: req.user._id });
  if (!detection) throw new HttpError(404, 'Detection not found.');
  return detection;
}

/** GET /api/detections/status: lets the page warn early if the AI service is offline. */
export const getStatus = asyncHandler(async (_req, res) => {
  res.json(await aiStatus());
});

/** POST /api/detections (multipart field "image") */
export const createDetection = asyncHandler(async (req, res) => {
  if (!req.image) {
    throw new HttpError(400, 'Please choose a photo of your cat or dog.', { errors: { image: 'Photo is required.' } });
  }

  // 1. Ask the AI service (throws a friendly HttpError for offline / not-a-pet / timeout)
  const result = await predictBreed(req.image);

  // 2. Only successful detections are stored, together with their photo
  const { key } = await storage.save(req.image.buffer, { folder: DETECTION_FOLDER, ext: req.image.ext });
  try {
    const detection = await Detection.create({
      owner: req.user._id,
      image: { key },
      species: result.species,
      breed: result.breed,
      confidence: result.confidence,
      top3: result.top3,
      lowConfidence: result.lowConfidence,
      models: result.models,
      inferenceMs: result.inferenceMs,
    });
    res.status(201).json({ detection: detection.toPublicJSON() });
  } catch (err) {
    await safeRemove(key);
    throw err;
  }
});

/** GET /api/detections?page=1&limit=12 (newest first) */
export const listDetections = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const filter = { owner: req.user._id };

  const [items, total] = await Promise.all([
    Detection.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('pet', 'name'),
    Detection.countDocuments(filter),
  ]);

  res.json({
    detections: items.map((d) => d.toPublicJSON()),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

/** DELETE /api/detections/:id (also deletes its photo) */
export const deleteDetection = asyncHandler(async (req, res) => {
  const detection = await findOwnDetection(req);
  await detection.deleteOne();
  await safeRemove(detection.image?.key);
  res.json({ message: 'Detection deleted.', id: detection._id.toString() });
});

/** POST /api/detections/:id/apply { petId }: set an existing pet's type and breed from the result. */
export const applyToPet = asyncHandler(async (req, res) => {
  const detection = await findOwnDetection(req);
  const { petId } = req.body;
  if (!mongoose.isValidObjectId(petId)) {
    throw new HttpError(400, 'Please choose one of your pets.', { errors: { petId: 'Please choose a pet.' } });
  }
  const pet = await Pet.findOne({ _id: petId, owner: req.user._id });
  if (!pet) throw new HttpError(404, 'Pet not found.');

  const profile = await findBreedProfile(detection.breed, detection.species);
  pet.set({ type: detection.species, breed: profile ? profile.name : detection.breed, breedSlug: profile ? profile.slug : null });
  await pet.save();
  detection.pet = pet._id;
  await detection.save();
  await detection.populate('pet', 'name');

  res.json({ pet: pet.toPublicJSON(), detection: detection.toPublicJSON() });
});

/**
 * POST /api/detections/:id/create-pet (multipart, same fields as POST /api/pets).
 * If no new photo is uploaded, the detection photo is copied and used as the pet photo
 * (a copy, so deleting the detection later doesn't remove the pet's photo).
 */
export const createPetFromDetection = asyncHandler(async (req, res) => {
  const detection = await findOwnDetection(req);
  const fields = await toPetFields(req.body);

  let photoKey = null;
  if (req.image) {
    ({ key: photoKey } = await storage.save(req.image.buffer, { folder: PET_FOLDER, ext: req.image.ext }));
  } else if (!req.body.removePhoto && detection.image?.key) {
    ({ key: photoKey } = await storage.copy(detection.image.key, { folder: PET_FOLDER }));
  }

  try {
    const pet = await Pet.create({ ...fields, owner: req.user._id, photo: { key: photoKey } });
    detection.pet = pet._id;
    await detection.save();
    await detection.populate('pet', 'name');
    res.status(201).json({ pet: pet.toPublicJSON(), detection: detection.toPublicJSON() });
  } catch (err) {
    await safeRemove(photoKey);
    throw err;
  }
});
