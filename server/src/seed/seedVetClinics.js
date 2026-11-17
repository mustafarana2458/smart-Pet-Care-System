/**
 * Seeds the Lahore vet clinics into MongoDB (run via src/seed/run.js).
 * Like the health seed, the data file is the source of truth: clinics are inserted or
 * updated by slug, and clinics removed from the file are removed from the database.
 */
import { VetClinic } from '../models/VetClinic.js';
import { vetClinics } from './data/vetClinics.js';

export async function seedVetClinics() {
  for (const doc of vetClinics) {
    await new VetClinic(doc).validate();
  }
  const result = await VetClinic.bulkWrite(
    vetClinics.map((doc) => ({ replaceOne: { filter: { slug: doc.slug }, replacement: doc, upsert: true } }))
  );
  const removed = await VetClinic.deleteMany({ slug: { $nin: vetClinics.map((d) => d.slug) } });
  return {
    inserted: result.upsertedCount,
    refreshed: result.matchedCount,
    removed: removed.deletedCount,
    total: vetClinics.length,
  };
}
