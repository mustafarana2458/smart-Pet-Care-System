/**
 * Health guidance topic (disease, parasite, emergency, vaccination schedule or care guide).
 * Content comes from backend/src/seed/data/healthGuides.js via `npm run seed:health`.
 */
import mongoose from 'mongoose';
import { adminContentPlugin } from './plugins/adminContent.js';

export const HEALTH_SPECIES = ['dog', 'cat'];
export const HEALTH_CATEGORIES = ['infectious', 'parasites', 'skin', 'emergency', 'conditions', 'vaccination', 'care'];
export const HEALTH_SEVERITIES = ['info', 'moderate', 'serious', 'emergency'];

const sourceSchema = new mongoose.Schema(
  { title: { type: String, required: true }, url: { type: String, required: true } },
  { _id: false }
);

const scheduleRowSchema = new mongoose.Schema(
  { age: { type: String, required: true }, vaccines: { type: String, required: true }, notes: { type: String, default: '' } },
  { _id: false }
);

const healthGuideSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    species: { type: [{ type: String, enum: HEALTH_SPECIES }], required: true },
    category: { type: String, enum: HEALTH_CATEGORIES, required: true, index: true },
    severity: { type: String, enum: HEALTH_SEVERITIES, default: 'info' },
    summary: { type: String, required: true },

    symptoms: { type: [String], default: [] },
    causes: { type: [String], default: [] },
    prevention: { type: [String], default: [] },
    vetCare: { type: [String], default: [] },      // what a vet typically does (no home dosing)
    firstAid: { type: [String], default: [] },     // safe first steps while getting to a vet
    tips: { type: [String], default: [] },         // care guides
    urgentSigns: { type: [String], default: [] },  // "See a vet immediately if..."
    schedule: { type: [scheduleRowSchema], default: [] }, // vaccination topics

    pakistanNote: { type: String, default: '' },
    zoonotic: { type: Boolean, default: false },   // can spread to people
    zoonoticNote: { type: String, default: '' },

    tags: { type: [String], default: [] },         // extra search words, incl. local names
    sources: { type: [sourceSchema], default: [] },
    lastReviewed: { type: Date, required: true },
    reviewedBy: { type: String, default: '' },     // e.g. "Dr. A. Khan, DVM" once reviewed
  },
  { timestamps: true }
);

healthGuideSchema.index({ species: 1, category: 1 });

const SEVERITY_ORDER = { emergency: 0, serious: 1, moderate: 2, info: 3 };

/** Short version for lists. */
healthGuideSchema.methods.toSummaryJSON = function toSummaryJSON() {
  return {
    slug: this.slug,
    title: this.title,
    species: this.species,
    category: this.category,
    severity: this.severity,
    summary: this.summary,
    zoonotic: this.zoonotic,
  };
};

/** Full topic. */
healthGuideSchema.methods.toDetailJSON = function toDetailJSON() {
  return {
    ...this.toSummaryJSON(),
    symptoms: this.symptoms,
    causes: this.causes,
    prevention: this.prevention,
    vetCare: this.vetCare,
    firstAid: this.firstAid,
    tips: this.tips,
    urgentSigns: this.urgentSigns,
    schedule: this.schedule.map(({ age, vaccines, notes }) => ({ age, vaccines, notes })),
    pakistanNote: this.pakistanNote,
    zoonoticNote: this.zoonoticNote,
    sources: this.sources.map(({ title, url }) => ({ title, url })),
    lastReviewed: this.lastReviewed,
    reviewedBy: this.reviewedBy,
  };
};

export { SEVERITY_ORDER };
// Admin edits and soft deletes (see plugins/adminContent.js)
healthGuideSchema.plugin(adminContentPlugin);

export const HealthGuide = mongoose.model('HealthGuide', healthGuideSchema);
