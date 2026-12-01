/**
 * Demo data for presentations:  npm run seed:demo
 *
 * Creates (or resets) the demo account with 3 pets and diet plans. If photos are placed in
 * backend/demo/ (see backend/demo/README.md) they become the pet photos, and, when the AI
 * service is running, real breed detections are created from them.
 * Missing photos or an offline AI service never make this fail; those parts are skipped.
 *
 * Only the demo account is touched; other users' data is never changed.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Pet } from '../models/Pet.js';
import { Detection } from '../models/Detection.js';
import { DietPlan } from '../models/DietPlan.js';
import { BreedProfile } from '../models/BreedProfile.js';
import { storage, safeRemove } from '../services/storage/index.js';
import { predictBreed } from '../services/aiClient.js';
import { detectImageType } from '../middleware/upload.js';
import { createDietPlanForPet } from '../services/diet/planService.js';
import { birthDateFromAge } from '../utils/age.js';

export const DEMO_EMAIL = 'demo@smartpetcare.test';
export const DEMO_PASSWORD = 'Demo@1234';

// Photos are read from backend/demo/ (DEMO_PHOTO_DIR can point elsewhere, e.g. for testing)
const DEMO_DIR = process.env.DEMO_PHOTO_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../demo');
const EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const DEMO_PETS = [
  {
    photo: 'labrador',
    pet: { name: 'Max', type: 'dog', breedSlug: 'labrador-retriever', gender: 'male', neutered: 'yes', activityLevel: 'normal', age: [3, 0], weightKg: 30, notes: 'Loves fetch and swimming. Food-motivated: watch the treats!' },
    diet: { foodType: 'dry', foodKcalPerKg: 3600 },
  },
  {
    photo: 'persian',
    pet: { name: 'Luna', type: 'cat', breedSlug: 'persian', gender: 'female', neutered: 'yes', activityLevel: 'low', age: [2, 0], weightKg: 4, notes: 'Indoor cat. Daily brushing.' },
    diet: { foodType: 'wet' },
  },
  {
    photo: 'desi-puppy',
    pet: { name: 'Sheru', type: 'dog', breedSlug: 'mixed-dog', gender: 'male', neutered: 'no', activityLevel: 'normal', age: [0, 5], weightKg: 7, notes: 'Rescued local (desi) puppy. Vaccination course in progress.' },
    diet: null, // left without a plan so the "create a diet plan" flow can be shown live
  },
];

async function findPhoto(base) {
  for (const ext of EXTENSIONS) {
    const file = path.join(DEMO_DIR, base + ext);
    try {
      const buffer = await fs.readFile(file);
      const type = detectImageType(buffer);
      if (!type) {
        console.log(`[demo] ${path.basename(file)} is not a valid JPG/PNG/WebP image; skipped.`);
        return null;
      }
      return { buffer, ext: type, file: path.basename(file) };
    } catch { /* try the next extension */ }
  }
  return null;
}

async function removeDemoUser() {
  const user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) return;
  const [pets, detections] = await Promise.all([Pet.find({ owner: user._id }), Detection.find({ owner: user._id })]);
  await Promise.all([...pets.map((p) => safeRemove(p.photo?.key)), ...detections.map((d) => safeRemove(d.image?.key))]);
  await Promise.all([
    Pet.deleteMany({ owner: user._id }),
    Detection.deleteMany({ owner: user._id }),
    DietPlan.deleteMany({ owner: user._id }),
  ]);
  await user.deleteOne();
}

export async function seedDemo() {
  const breedCount = await BreedProfile.countDocuments();
  if (!breedCount) throw new Error('Breed profiles are missing. Run "npm run seed" first.');

  await removeDemoUser();
  const user = await User.create({
    name: 'Demo User',
    email: DEMO_EMAIL,
    phone: '',
    passwordHash: await User.hashPassword(DEMO_PASSWORD),
    emailVerified: true, // demo address cannot receive mail, so skip the verification banner
  });

  let aiAvailable = true;
  const summary = { pets: 0, photos: 0, detections: 0, plans: 0, notes: [] };

  for (const demo of DEMO_PETS) {
    const profile = await BreedProfile.findOne({ slug: demo.pet.breedSlug });
    const photo = await findPhoto(demo.photo);
    const { age, ...fields } = demo.pet;

    let photoKey = null;
    if (photo) {
      ({ key: photoKey } = await storage.save(photo.buffer, { folder: 'pets', ext: photo.ext }));
      summary.photos += 1;
    } else {
      summary.notes.push(`No photo for ${fields.name}: add backend/demo/${demo.photo}.jpg to show one.`);
    }

    const pet = await Pet.create({
      ...fields,
      breed: profile.name,
      owner: user._id,
      birthDate: birthDateFromAge(age[0], age[1]),
      photo: { key: photoKey },
    });
    summary.pets += 1;

    // Real detection from the same photo, if the AI service is running
    if (photo && aiAvailable) {
      try {
        const result = await predictBreed({ buffer: photo.buffer, ext: photo.ext });
        const { key } = await storage.save(photo.buffer, { folder: 'detections', ext: photo.ext });
        await Detection.create({
          owner: user._id,
          image: { key },
          species: result.species,
          breed: result.breed,
          confidence: result.confidence,
          top3: result.top3,
          lowConfidence: result.lowConfidence,
          models: result.models,
          inferenceMs: result.inferenceMs,
          pet: pet._id,
        });
        summary.detections += 1;
      } catch (err) {
        if (err.details?.code === 'AI_OFFLINE' || err.status === 503 || err.status === 504) {
          aiAvailable = false;
          summary.notes.push('AI service not running: detections were skipped (start "npm run dev" and run seed:demo again to add them).');
        } else {
          summary.notes.push(`Detection for ${photo.file} skipped: ${err.message}`);
        }
      }
    }

    if (demo.diet) {
      await createDietPlanForPet(pet, {
        weightKg: fields.weightKg,
        neutered: fields.neutered,
        activityLevel: fields.activityLevel,
        foodType: demo.diet.foodType,
        foodKcalPerKg: demo.diet.foodKcalPerKg,
        medicalCondition: false,
        updatePet: false,
      });
      summary.plans += 1;
    }
  }
  return summary;
}

// Run directly
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let code = 0;
  try {
    await connectDB();
    const s = await seedDemo();
    console.log(`[demo] Demo account ready: ${s.pets} pets, ${s.photos} photos, ${s.detections} detections, ${s.plans} diet plans.`);
    for (const note of s.notes) console.log(`[demo] Note: ${note}`);
    console.log(`[demo] Sign in with  ${DEMO_EMAIL}  /  ${DEMO_PASSWORD}`);
  } catch (err) {
    console.error(`[demo] Failed: ${err.message}`);
    code = 1;
  } finally {
    await disconnectDB().catch(() => {});
  }
  process.exit(code);
}
