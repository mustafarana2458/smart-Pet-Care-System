/**
 * Validation for pet create/update. Bodies arrive as multipart/form-data (because of the
 * optional photo), so every value is a string: empty strings mean "not provided" and
 * numbers are coerced.
 */
import { z } from 'zod';
import { PET_TYPES, PET_GENDERS, NEUTER_STATUS, ACTIVITY_LEVELS } from '../models/Pet.js';

/** Treat "", null and undefined as "not provided". */
const blankToUndefined = (v) => (v === '' || v === null || v === undefined ? undefined : v);

const optionalInt = (min, max, label) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: `${label} must be a number.` })
      .int(`${label} must be a whole number.`)
      .min(min, `${label} must be at least ${min}.`)
      .max(max, `${label} must be at most ${max}.`)
      .optional()
  );

export const petSchema = z
  .object({
    name: z
      .string({ error: 'Pet name is required.' })
      .trim()
      .min(1, 'Pet name is required.')
      .max(40, 'Pet name must be at most 40 characters.'),
    type: z.enum(PET_TYPES, { error: 'Please choose Dog or Cat.' }),
    breed: z.string().trim().max(60, 'Breed must be at most 60 characters.').optional().default(''),
    // Chosen from the breed picker; empty = match the breed text automatically
    breedSlug: z.preprocess(blankToUndefined, z.string().trim().max(80).regex(/^[a-z0-9-]+$/, 'Invalid breed.').optional()),
    gender: z.enum(PET_GENDERS, { error: 'Please choose a valid gender.' }).optional().default('unknown'),
    neutered: z.enum(NEUTER_STATUS, { error: 'Please choose yes, no or unknown.' }).optional().default('unknown'),
    activityLevel: z.enum(ACTIVITY_LEVELS, { error: 'Please choose an activity level.' }).optional().default('normal'),
    ageYears: optionalInt(0, 30, 'Years'),
    ageMonths: optionalInt(0, 11, 'Months'),
    weightKg: z.preprocess(
      blankToUndefined,
      z.coerce
        .number({ error: 'Weight must be a number.' })
        .min(0.1, 'Weight must be at least 0.1 kg.')
        .max(150, 'Weight must be at most 150 kg.')
        .optional()
    ),
    notes: z.string().trim().max(1000, 'Notes must be at most 1000 characters.').optional().default(''),
    // Edit form only: "true" to delete the existing photo without uploading a new one
    removePhoto: z.enum(['true', 'false']).optional().default('false').transform((v) => v === 'true'),
  });
