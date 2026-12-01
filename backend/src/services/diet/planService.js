/**
 * Creates and saves a diet plan for one pet. Used by the API (POST /api/diet-plans)
 * and by the demo-data seed, so both produce identical plans.
 */
import { BreedProfile } from '../../models/BreedProfile.js';
import { DietPlan, MAX_PLANS_PER_PET } from '../../models/DietPlan.js';
import { findBreedProfile } from '../breedMatch.js';
import { calculateDietPlan } from './calculator.js';
import { getCurrentRules } from './rules.js';
import { situationNotes } from './foodGuide.js';
import { ageFromBirthDate, birthDateFromAge } from '../../utils/age.js';
import { HttpError } from '../../utils/httpError.js';

/** Breed diet notes that only apply to growing animals. */
const GROWTH_NOTE = /\b(puppy|puppies|kitten)\b/i;

const fieldError = (field, message) => new HttpError(400, message, { errors: { [field]: message } });

export async function breedProfileForPet(pet) {
  if (pet.breedSlug) return BreedProfile.findOne({ slug: pet.breedSlug });
  return pet.breed ? findBreedProfile(pet.breed, pet.type) : null;
}

/**
 * @param {import('mongoose').Document} pet  the pet (owner taken from it)
 * @param {object} body  validated input (see validators/diet.schemas.js)
 * @returns {Promise<{ plan, pet }>}
 */
export async function createDietPlanForPet(pet, body) {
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

  const detail = profile ? profile.toDetailJSON() : null;
  const breedWeightKg = detail?.weightKg ?? null; // may contain open ranges (min or max null)
  const lifeExpectancyYears = detail?.lifeExpectancyYears?.min != null && detail?.lifeExpectancyYears?.max != null
    ? detail.lifeExpectancyYears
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
    medicalCondition: !!body.medicalCondition,
  };

  // The admin's current diet rules (Admin Panel → Diet Rules); the version is saved with the plan
  const { version: rulesVersion, rules } = await getCurrentRules();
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
  }, rules);
  result.rulesVersion = rulesVersion;

  const plan = await DietPlan.create({
    owner: pet.owner,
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
  const old = await DietPlan.find({ owner: pet.owner, pet: pet._id }).sort({ createdAt: -1 }).skip(MAX_PLANS_PER_PET).select('_id');
  if (old.length) await DietPlan.deleteMany({ _id: { $in: old.map((p) => p._id) } });

  // Save the latest weight, neuter status, activity (and age if it was unknown) back to the pet
  if (body.updatePet !== false) {
    pet.set({ weightKg: inputs.weightKg, neutered: inputs.neutered, activityLevel: inputs.activity });
    if (!pet.birthDate) pet.birthDate = birthDateFromAge(Math.floor(ageMonths / 12), ageMonths % 12);
    await pet.save();
  }

  return { plan, pet };
}
