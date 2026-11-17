/**
 * Diet plans per pet.
 *   POST   /api/diet-plans                  generate + save a plan (optionally updates the pet)
 *   GET    /api/diet-plans?petId=           plan history for a pet (newest first)
 *   GET    /api/diet-plans/latest?petId=    latest plan + "may be out of date" check
 *   GET    /api/diet-plans/:id              full plan with food guidance
 *   DELETE /api/diet-plans/:id
 */
import mongoose from 'mongoose';
import { Pet } from '../models/Pet.js';
import { BreedProfile } from '../models/BreedProfile.js';
import { DietPlan, MAX_PLANS_PER_PET } from '../models/DietPlan.js';
import { findBreedProfile } from '../services/breedMatch.js';
import { calculateDietPlan, getLifeStage } from '../services/diet/calculator.js';
import { DIET_SOURCES } from '../services/diet/constants.js';
import {
  FOODS_TO_AVOID, SAFE_FOODS, WATER_AND_SUMMER_TIPS, HOME_COOKED_WARNINGS, DIET_DISCLAIMER, situationNotes,
} from '../services/diet/foodGuide.js';
import { ageFromBirthDate, birthDateFromAge } from '../utils/age.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

async function findOwnPet(req, petId) {
  if (!mongoose.isValidObjectId(petId)) throw new HttpError(404, 'Pet not found.');
  const pet = await Pet.findOne({ _id: petId, owner: req.user._id });
  if (!pet) throw new HttpError(404, 'Pet not found.');
  return pet;
}

async function findOwnPlan(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Diet plan not found.');
  const plan = await DietPlan.findOne({ _id: req.params.id, owner: req.user._id });
  if (!plan) throw new HttpError(404, 'Diet plan not found.');
  return plan;
}

async function breedProfileForPet(pet) {
  if (pet.breedSlug) return BreedProfile.findOne({ slug: pet.breedSlug });
  return pet.breed ? findBreedProfile(pet.breed, pet.type) : null;
}

/** Breed diet notes that only apply to growing animals. */
const GROWTH_NOTE = /\b(puppy|puppies|kitten)\b/i;

const fieldError = (field, message) => new HttpError(400, message, { errors: { [field]: message } });

/** Full plan for the client: stored calculation + current food guidance. */
function toDetailJSON(plan) {
  const species = plan.inputs.species;
  return {
    ...plan.toSummaryJSON(),
    inputs: plan.inputs,
    result: plan.result,
    breedDietNotes: plan.breedDietNotes,
    situationNotes: plan.situationNotes,
    guidance: {
      foodsToAvoid: FOODS_TO_AVOID.filter((f) => f.species.includes(species)),
      safeFoods: SAFE_FOODS[species],
      waterAndSummerTips: WATER_AND_SUMMER_TIPS,
      homeCookedWarning: HOME_COOKED_WARNINGS[species],
      disclaimer: DIET_DISCLAIMER,
      sources: DIET_SOURCES,
    },
  };
}

export const createPlan = asyncHandler(async (req, res) => {
  const body = req.body;
  const pet = await findOwnPet(req, body.petId);

  // Age: from the form if given, otherwise from the pet profile
  let ageMonths;
  if (body.ageYears !== undefined || body.ageMonths !== undefined) {
    ageMonths = (body.ageYears ?? 0) * 12 + (body.ageMonths ?? 0);
  } else if (pet.birthDate) {
    ageMonths = ageFromBirthDate(pet.birthDate).totalMonths;
  } else {
    throw fieldError('ageYears', 'Please enter your pet’s age.');
  }

  const profile = await breedProfileForPet(pet);
  let sizeGroup = profile?.sizeGroup ?? null;
  let sizeSource = sizeGroup ? 'breed' : 'none';
  if (!sizeGroup && body.expectedSize) {
    sizeGroup = body.expectedSize;
    sizeSource = 'owner';
  }
  if (!sizeGroup && pet.type === 'dog') {
    throw fieldError('expectedSize', 'The breed’s size is unknown: please choose the expected adult size.');
  }

  const breedWeightKg = profile?.weightKg?.male?.min != null && profile?.weightKg?.female?.min != null
    ? { male: { min: profile.weightKg.male.min, max: profile.weightKg.male.max }, female: { min: profile.weightKg.female.min, max: profile.weightKg.female.max } }
    : null;
  const lifeExpectancyYears = profile?.lifeExpectancyYears?.min != null
    ? { min: profile.lifeExpectancyYears.min, max: profile.lifeExpectancyYears.max }
    : null;

  const inputs = {
    species: pet.type,
    breedSlug: profile?.slug ?? null,
    breedName: profile?.name || pet.breed || '',
    sizeGroup,
    sizeSource,
    ageMonths,
    sex: pet.gender,
    weightKg: body.weightKg,
    neutered: body.neutered,
    activity: body.activityLevel,
    foodType: body.foodType,
    foodKcalPerKg: body.foodKcalPerKg ?? null,
    medicalCondition: body.medicalCondition,
  };

  const result = calculateDietPlan({
    species: inputs.species,
    ageMonths,
    weightKg: inputs.weightKg,
    sex: inputs.sex,
    neutered: inputs.neutered,
    activity: inputs.activity,
    foodType: inputs.foodType,
    foodKcalPerKg: inputs.foodKcalPerKg,
    sizeGroup,
    lifeExpectancyYears,
    breedWeightKg,
  });

  const plan = await DietPlan.create({
    owner: req.user._id,
    pet: pet._id,
    petName: pet.name,
    inputs,
    result,
    // Breed notes about puppies/kittens only apply while the pet is still growing
    breedDietNotes: (profile?.dietNotes ?? []).filter(
      (note) => result.lifeStage.stage === 'young' || !GROWTH_NOTE.test(note)
    ),
    situationNotes: situationNotes({
      species: inputs.species,
      stage: result.lifeStage.stage,
      sizeGroup,
      medicalCondition: inputs.medicalCondition,
      weightStatus: result.weight.status,
    }),
  });

  // Keep only the newest plans for this pet
  const old = await DietPlan.find({ owner: req.user._id, pet: pet._id }).sort({ createdAt: -1 }).skip(MAX_PLANS_PER_PET).select('_id');
  if (old.length) await DietPlan.deleteMany({ _id: { $in: old.map((p) => p._id) } });

  // Save the latest weight, neuter status, activity (and age if it was unknown) back to the pet
  if (body.updatePet) {
    pet.set({ weightKg: inputs.weightKg, neutered: inputs.neutered, activityLevel: inputs.activity });
    if (!pet.birthDate) pet.birthDate = birthDateFromAge(Math.floor(ageMonths / 12), ageMonths % 12);
    await pet.save();
  }

  res.status(201).json({ plan: toDetailJSON(plan), pet: pet.toPublicJSON() });
});

export const listPlans = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.petId) {
    const pet = await findOwnPet(req, req.query.petId);
    filter.pet = pet._id;
  }
  const plans = await DietPlan.find(filter).sort({ createdAt: -1 }).limit(50);
  res.json({ plans: plans.map((p) => p.toSummaryJSON()) });
});

export const latestPlan = asyncHandler(async (req, res) => {
  const pet = await findOwnPet(req, req.query.petId);
  const plan = await DietPlan.findOne({ owner: req.user._id, pet: pet._id }).sort({ createdAt: -1 });
  if (!plan) return res.json({ plan: null, outdated: [] });

  // Is the plan still based on the pet's current data?
  const outdated = [];
  if (pet.weightKg != null && Math.abs(pet.weightKg - plan.inputs.weightKg) >= 0.1) {
    outdated.push(`Weight changed (${plan.inputs.weightKg} kg → ${pet.weightKg} kg)`);
  }
  if (pet.type !== plan.inputs.species) outdated.push('Pet type changed');
  if (pet.birthDate) {
    const age = ageFromBirthDate(pet.birthDate).totalMonths;
    const nowStage = getLifeStage({ species: pet.type, ageMonths: age, sizeGroup: plan.inputs.sizeGroup }).stage;
    if (nowStage !== plan.result.lifeStage.stage) outdated.push('Life stage changed');
  }
  res.json({ plan: toDetailJSON(plan), outdated });
});

export const getPlan = asyncHandler(async (req, res) => {
  const plan = await findOwnPlan(req);
  res.json({ plan: toDetailJSON(plan) });
});

export const deletePlan = asyncHandler(async (req, res) => {
  const plan = await findOwnPlan(req);
  await plan.deleteOne();
  res.json({ message: 'Diet plan deleted.', id: plan._id.toString() });
});
