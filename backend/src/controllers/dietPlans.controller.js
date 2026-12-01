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
import { DietPlan } from '../models/DietPlan.js';
import { getLifeStage } from '../services/diet/calculator.js';
import { createDietPlanForPet } from '../services/diet/planService.js';
import { DIET_SOURCES } from '../services/diet/constants.js';
import {
  FOODS_TO_AVOID, SAFE_FOODS, WATER_AND_SUMMER_TIPS, HOME_COOKED_WARNINGS, DIET_DISCLAIMER, DIET_USAGE_NOTE,
} from '../services/diet/foodGuide.js';
import { ageFromBirthDate } from '../utils/age.js';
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

/** Full plan for the client: stored calculation + current food guidance. */
export function toDetailJSON(plan) {
  const species = plan.inputs.species;
  return {
    ...plan.toSummaryJSON(),
    inputs: plan.inputs,
    result: plan.result,
    breedDietNotes: plan.breedDietNotes,
    situationNotes: plan.situationNotes,
    guidance: {
      foodsToAvoid: FOODS_TO_AVOID.filter((f) => f.species.includes(species)),
      // The cat treat limit follows the rules this plan was calculated with (10% by default)
      safeFoods: SAFE_FOODS[species].map((f) => ({ ...f, note: f.note.replace('max 10%', `max ${plan.result?.treats?.percent ?? 10}%`) })),
      waterAndSummerTips: WATER_AND_SUMMER_TIPS,
      homeCookedWarning: HOME_COOKED_WARNINGS[species],
      disclaimer: DIET_DISCLAIMER,
      usageNote: DIET_USAGE_NOTE,
      sources: DIET_SOURCES,
    },
  };
}

export const createPlan = asyncHandler(async (req, res) => {
  const pet = await findOwnPet(req, req.body.petId);
  const { plan, pet: updatedPet } = await createDietPlanForPet(pet, req.body);
  res.status(201).json({ plan: toDetailJSON(plan), pet: updatedPet.toPublicJSON() });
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
