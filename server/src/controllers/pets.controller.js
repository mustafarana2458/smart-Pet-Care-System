/**
 * Pet profile CRUD. Every query is scoped to the signed-in user (`owner: req.user._id`),
 * so a user can never read or change another user's pets (they get 404).
 */
import mongoose from 'mongoose';
import { Pet } from '../models/Pet.js';
import { Detection } from '../models/Detection.js';
import { DietPlan } from '../models/DietPlan.js';
import { BreedProfile } from '../models/BreedProfile.js';
import { findBreedProfile } from '../services/breedMatch.js';
import { storage, safeRemove } from '../services/storage/index.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { birthDateFromAge } from '../utils/age.js';

const PHOTO_FOLDER = 'pets';

/**
 * Link the pet to a breed profile:
 *  - breedSlug chosen in the breed picker → must exist for this pet type; breed text = profile name
 *  - otherwise the breed text is matched automatically (AI names, profile names, aliases)
 */
async function resolveBreed({ type, breed, breedSlug }) {
  if (breedSlug) {
    const profile = await BreedProfile.findOne({ slug: breedSlug, species: type });
    if (!profile) {
      throw new HttpError(400, 'Please choose a breed that matches the pet type.', {
        errors: { breed: 'Please choose a breed that matches the pet type.' },
      });
    }
    return { breed: profile.name, breedSlug: profile.slug };
  }
  const text = (breed || '').trim();
  if (!text) return { breed: '', breedSlug: null };
  const profile = await findBreedProfile(text, type);
  return { breed: text, breedSlug: profile ? profile.slug : null };
}

/** Map validated form fields to model fields (also used when creating a pet from a detection). */
export async function toPetFields(body) {
  const hasAge = body.ageYears !== undefined || body.ageMonths !== undefined;
  return {
    name: body.name,
    type: body.type,
    ...(await resolveBreed(body)),
    gender: body.gender,
    neutered: body.neutered,
    activityLevel: body.activityLevel,
    birthDate: hasAge ? birthDateFromAge(body.ageYears ?? 0, body.ageMonths ?? 0) : null,
    weightKg: body.weightKg ?? null,
    notes: body.notes,
  };
}

/** Load a pet owned by the current user, or throw 404. */
async function findOwnPet(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Pet not found.');
  const pet = await Pet.findOne({ _id: id, owner: req.user._id });
  if (!pet) throw new HttpError(404, 'Pet not found.');
  return pet;
}

/** GET /api/pets */
export const listPets = asyncHandler(async (req, res) => {
  const pets = await Pet.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ pets: pets.map((p) => p.toPublicJSON()) });
});

/** GET /api/pets/:id */
export const getPet = asyncHandler(async (req, res) => {
  const pet = await findOwnPet(req);
  res.json({ pet: pet.toPublicJSON() });
});

/** POST /api/pets (multipart; optional "photo" file) */
export const createPet = asyncHandler(async (req, res) => {
  const fields = await toPetFields(req.body); // validate the breed before saving any file
  let photoKey = null;
  if (req.image) {
    ({ key: photoKey } = await storage.save(req.image.buffer, { folder: PHOTO_FOLDER, ext: req.image.ext }));
  }

  try {
    const pet = await Pet.create({ ...fields, owner: req.user._id, photo: { key: photoKey } });
    res.status(201).json({ pet: pet.toPublicJSON() });
  } catch (err) {
    await safeRemove(photoKey); // don't leave an orphaned file behind
    throw err;
  }
});

/** PUT /api/pets/:id (multipart; optional new "photo", or removePhoto=true) */
export const updatePet = asyncHandler(async (req, res) => {
  const pet = await findOwnPet(req);
  const fields = await toPetFields(req.body);
  const oldKey = pet.photo?.key || null;

  let newKey = oldKey;
  if (req.image) {
    ({ key: newKey } = await storage.save(req.image.buffer, { folder: PHOTO_FOLDER, ext: req.image.ext }));
  } else if (req.body.removePhoto) {
    newKey = null;
  }

  pet.set({ ...fields, photo: { key: newKey } });
  try {
    await pet.save();
  } catch (err) {
    if (newKey !== oldKey) await safeRemove(newKey); // roll back the new upload
    throw err;
  }

  // Only delete the old file once the database update succeeded
  if (oldKey && oldKey !== newKey) await safeRemove(oldKey);
  res.json({ pet: pet.toPublicJSON() });
});

/** DELETE /api/pets/:id */
export const deletePet = asyncHandler(async (req, res) => {
  const pet = await findOwnPet(req);
  await pet.deleteOne();
  // Keep detection history, but unlink it from the deleted pet
  await Detection.updateMany({ owner: req.user._id, pet: pet._id }, { $set: { pet: null } });
  // Diet plans belong to the pet, so they are removed with it
  await DietPlan.deleteMany({ owner: req.user._id, pet: pet._id });
  await safeRemove(pet.photo?.key);
  res.json({ message: 'Pet deleted.', id: pet._id.toString() });
});
