/**
 * Breed health profile. Content comes from backend/src/seed/data/breeds/ via `npm run seed:breeds`.
 *
 * Tiers:
 *  - full:  detailed profile (common breeds in Pakistan)
 *  - short: weight, life expectancy and the best-documented breed issues
 *  - basic: name and size group only; the app falls back to general species guidance
 */
import mongoose from 'mongoose';
import { adminContentPlugin } from './plugins/adminContent.js';

export const BREED_TIERS = ['full', 'short', 'basic'];
export const SIZE_GROUPS = ['toy', 'small', 'medium', 'large', 'giant'];
export const HEAT_TOLERANCE = ['low', 'moderate', 'good'];

const rangeSchema = new mongoose.Schema({ min: Number, max: Number }, { _id: false });

const issueSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    explanation: { type: String, required: true },
    earlySigns: { type: [String], default: [] },
    prevention: { type: [String], default: [] }, // prevention and screening
    healthGuideSlug: { type: String, default: null },
  },
  { _id: false }
);

const sourceSchema = new mongoose.Schema(
  { title: { type: String, required: true }, url: { type: String, default: '' } },
  { _id: false }
);

const breedProfileSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    species: { type: String, enum: ['dog', 'cat'], required: true, index: true },
    tier: { type: String, enum: BREED_TIERS, required: true },
    isMixed: { type: Boolean, default: false },          // mixed / local / domestic profile
    detectable: { type: Boolean, default: true },        // can the AI output this breed?
    aiLabels: { type: [String], default: [] },           // names the AI service outputs for this breed
    aliases: { type: [String], default: [] },            // other names users may type
    sizeGroup: { type: String, enum: [...SIZE_GROUPS, null], default: null },
    weightKg: { male: rangeSchema, female: rangeSchema }, // typical adult weight
    lifeExpectancyYears: rangeSchema,
    weightNote: { type: String, default: '' },          // e.g. how an AKC open range was interpreted
    overview: { type: String, default: '' },
    healthIssues: { type: [issueSchema], default: [] },
    care: {
      coat: { type: String, default: '' },
      exercise: { type: String, default: '' },
      heatTolerance: { type: String, enum: [...HEAT_TOLERANCE, null], default: null },
      heatNote: { type: String, default: '' },
    },
    dietNotes: { type: [String], default: [] },
    generalGuidanceOnly: { type: Boolean, default: false }, // no reliable breed-specific data exists
    note: { type: String, default: '' },
    sources: { type: [sourceSchema], default: [] },
    lastReviewed: { type: Date, required: true },
    reviewedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

/** { min, max } where either end may be null for open ranges ("up to 30 lb", "100 lb & up"). */
const range = (r) => (r && (r.min != null || r.max != null) ? { min: r.min ?? null, max: r.max ?? null } : null);

breedProfileSchema.methods.toSummaryJSON = function toSummaryJSON() {
  return {
    slug: this.slug,
    name: this.name,
    species: this.species,
    tier: this.tier,
    isMixed: this.isMixed,
    detectable: this.detectable,
    sizeGroup: this.sizeGroup,
    issueCount: this.healthIssues.length,
  };
};

breedProfileSchema.methods.toDetailJSON = function toDetailJSON() {
  return {
    ...this.toSummaryJSON(),
    aliases: this.aliases,
    weightKg: range(this.weightKg?.male) && range(this.weightKg?.female)
      ? { male: range(this.weightKg.male), female: range(this.weightKg.female) }
      : null,
    lifeExpectancyYears: range(this.lifeExpectancyYears),
    weightNote: this.weightNote || '',
    overview: this.overview,
    healthIssues: this.healthIssues.map((i) => ({
      name: i.name,
      explanation: i.explanation,
      earlySigns: i.earlySigns,
      prevention: i.prevention,
      healthGuideSlug: i.healthGuideSlug,
    })),
    care: {
      coat: this.care?.coat || '',
      exercise: this.care?.exercise || '',
      heatTolerance: this.care?.heatTolerance || null,
      heatNote: this.care?.heatNote || '',
    },
    dietNotes: this.dietNotes,
    generalGuidanceOnly: this.generalGuidanceOnly,
    note: this.note,
    sources: this.sources.map(({ title, url }) => ({ title, url })),
    lastReviewed: this.lastReviewed,
    reviewedBy: this.reviewedBy,
  };
};

// Admin edits and soft deletes (see plugins/adminContent.js)
breedProfileSchema.plugin(adminContentPlugin);

export const BreedProfile = mongoose.model('BreedProfile', breedProfileSchema);
