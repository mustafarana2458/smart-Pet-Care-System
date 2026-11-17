/**
 * Input for generating a diet plan. Values are pre-filled from the pet in the form;
 * the form asks for whatever is missing (weight, age, expected size of mixed breeds).
 */
import { z } from 'zod';
import { NEUTER_STATUS, ACTIVITY_LEVELS } from '../models/Pet.js';
import { FOOD_TYPES } from '../models/DietPlan.js';

const blankToUndefined = (v) => (v === '' || v === null || v === undefined ? undefined : v);

const optionalInt = (min, max, label) =>
  z.preprocess(blankToUndefined, z.coerce.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`).max(max, `${label} must be at most ${max}.`).optional());

export const createDietPlanSchema = z.object({
  petId: z.string({ error: 'Please choose a pet.' }).regex(/^[a-f0-9]{24}$/, 'Please choose a pet.'),
  weightKg: z.coerce
    .number({ error: 'Weight is required to calculate calories.' })
    .min(0.1, 'Weight must be at least 0.1 kg.')
    .max(150, 'Weight must be at most 150 kg.'),
  // Only needed when the pet's age is not known yet
  ageYears: optionalInt(0, 30, 'Years'),
  ageMonths: optionalInt(0, 11, 'Months'),
  neutered: z.enum(NEUTER_STATUS, { error: 'Please choose whether your pet is neutered.' }),
  activityLevel: z.enum(ACTIVITY_LEVELS, { error: 'Please choose an activity level.' }),
  foodType: z.enum(FOOD_TYPES, { error: 'Please choose a food type.' }),
  foodKcalPerKg: z.preprocess(blankToUndefined, z.coerce.number({ error: 'Energy must be a number.' })
    .min(500, 'Food energy must be at least 500 kcal/kg (check the bag label).')
    .max(6000, 'Food energy must be at most 6000 kcal/kg (check the bag label).').optional()),
  medicalCondition: z.boolean({ error: 'medicalCondition must be true or false.' }).optional().default(false),
  // Dogs whose breed size is unknown (e.g. mixed breed)
  expectedSize: z.preprocess(blankToUndefined, z.enum(['toy', 'small', 'medium', 'large', 'giant'], { error: 'Please choose an expected adult size.' }).optional()),
  updatePet: z.boolean({ error: 'updatePet must be true or false.' }).optional().default(true),
});
