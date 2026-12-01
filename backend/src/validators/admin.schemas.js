/**
 * Request body schemas for the Admin Panel (report FR-13 breed information, FR-14 health
 * guidance, FR-15 diet rules). The admin edits the text and numbers people read; technical
 * fields (slug, AI labels, profile tier, vaccination schedules) are not editable here.
 * Field errors use dotted paths, e.g. "healthIssues.2.name", so the form can show them in place.
 */
import { z } from 'zod';
import { SIZE_GROUPS, HEAT_TOLERANCE } from '../models/BreedProfile.js';
import { HEALTH_CATEGORIES, HEALTH_SEVERITIES, HEALTH_SPECIES } from '../models/HealthGuide.js';

const text = (label, max, { required = false } = {}) => {
  const s = z.string({ error: `${label} must be text.` }).trim().max(max, `${label} must be at most ${max} characters.`);
  return required ? s.min(1, `${label} is required.`) : s.default('');
};

/** List of short texts (one per line in the form); blank lines are dropped. */
const textList = (label, { maxItems = 30, maxLength = 600 } = {}) => z
  .array(z.string().trim().max(maxLength, `Each ${label} line must be at most ${maxLength} characters.`))
  .max(maxItems, `At most ${maxItems} ${label} lines.`)
  .default([])
  .transform((list) => list.filter(Boolean));

const sources = z.array(z.object({
  title: text('Source title', 300, { required: true }),
  url: z.string().trim().max(500).refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Source link must start with http:// or https://').default(''),
})).max(20, 'At most 20 sources.').default([]);

const optionalNumber = (label, max) => z.union([z.number().min(0, `${label} cannot be negative.`).max(max, `${label} looks too large.`), z.null()]).default(null);

const range = (label, max) => z.object({ min: optionalNumber(label, max), max: optionalNumber(label, max) })
  .refine((r) => r.min == null || r.max == null || r.min <= r.max, { message: `${label}: the minimum must not be larger than the maximum.`, path: ['max'] });

const slugOrNull = z.union([z.string().trim().regex(/^[a-z0-9-]{1,80}$/, 'Choose a health topic from the list.'), z.null(), z.literal('')])
  .transform((v) => v || null)
  .default(null);

/** PUT /api/admin/breeds/:slug */
export const breedUpdateSchema = z.object({
  name: text('Breed name', 80, { required: true }),
  overview: text('Overview', 4000),
  sizeGroup: z.union([z.enum(SIZE_GROUPS), z.null()]).default(null),
  weightKg: z.object({ male: range('Male weight (kg)', 150), female: range('Female weight (kg)', 150) }),
  lifeExpectancyYears: range('Life expectancy (years)', 40),
  weightNote: text('Weight note', 600),
  healthIssues: z.array(z.object({
    name: text('Issue name', 120, { required: true }),
    explanation: text('Explanation', 2000, { required: true }),
    earlySigns: textList('early sign'),
    prevention: textList('prevention'),
    healthGuideSlug: slugOrNull,
  })).max(30, 'At most 30 health issues.').default([]),
  care: z.object({
    coat: text('Coat care', 1500),
    exercise: text('Exercise', 1500),
    heatTolerance: z.union([z.enum(HEAT_TOLERANCE), z.null()]).default(null),
    heatNote: text('Heat note', 1500),
  }),
  dietNotes: textList('diet note'),
  generalGuidanceOnly: z.boolean().default(false),
  note: text('Note', 1500),
  sources,
  reviewedBy: text('Reviewed by', 120),
});

/** PUT /api/admin/health-guides/:slug */
export const healthGuideUpdateSchema = z.object({
  title: text('Title', 150, { required: true }),
  summary: text('Summary', 2000, { required: true }),
  species: z.array(z.enum(HEALTH_SPECIES)).min(1, 'Choose dog, cat or both.'),
  category: z.enum(HEALTH_CATEGORIES, { error: 'Choose a category.' }),
  severity: z.enum(HEALTH_SEVERITIES, { error: 'Choose a severity.' }),
  symptoms: textList('symptom'),
  causes: textList('cause'),
  prevention: textList('prevention'),
  vetCare: textList('vet care'),
  firstAid: textList('first aid'),
  tips: textList('tip'),
  urgentSigns: textList('urgent sign'),
  pakistanNote: text('Pakistan note', 1500),
  zoonotic: z.boolean().default(false),
  zoonoticNote: text('Zoonotic note', 1000),
  tags: textList('tag', { maxItems: 40, maxLength: 60 }),
  sources: sources.refine((list) => list.every((s) => s.url), 'Every health source needs a link.'),
  reviewedBy: text('Reviewed by', 120),
});

/** Energy factor: multiplier of the resting energy requirement (RER). */
const factor = z.number({ error: 'Enter a number.' }).min(0.5, 'Factors are between 0.5 and 6.').max(6, 'Factors are between 0.5 and 6.');

/** PUT /api/admin/diet-rules (same shape as DEFAULT_DIET_RULES in services/diet/constants.js) */
export const dietRulesSchema = z.object({
  rules: z.object({
    factors: z.object({
      dog: z.object({
        puppyUnder4Months: factor,
        puppy4MonthsToAdult: factor,
        adult: z.object({ low: factor, normalNeutered: factor, normalIntact: factor, active: factor, working: factor }),
        senior: z.object({ low: factor, normal: factor, active: factor, working: factor }),
      }),
      cat: z.object({
        kitten: factor,
        adult: z.object({ low: factor, normalNeutered: factor, normalIntact: factor, activeNeutered: factor, activeIntact: factor }),
        senior: z.object({ low: factor, normal: factor, active: factor }),
      }),
    }),
    treatPercent: z.number({ error: 'Enter a number.' }).min(0, 'Between 0 and 25%.').max(25, 'Between 0 and 25%.'),
    waterMlPerKcal: z.number({ error: 'Enter a number.' }).min(0.5, 'Between 0.5 and 2 ml.').max(2, 'Between 0.5 and 2 ml.'),
    weightFlagPercent: z.number({ error: 'Enter a number.' }).min(0, 'Between 0 and 50%.').max(50, 'Between 0 and 50%.'),
  }),
  note: text('Note', 200),
});

/** POST /api/admin/diet-rules/restore */
export const dietRulesRestoreSchema = z.object({
  version: z.number({ error: 'Choose a version.' }).int().min(0),
});
