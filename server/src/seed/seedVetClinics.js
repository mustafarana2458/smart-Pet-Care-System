/**
 * Seeds the vet clinics for all of Pakistan into MongoDB (run via src/seed/run.js):
 *   - vetClinics.js          Lahore, researched by hand
 *   - vetClinicsPakistan.js  other major cities, researched by hand
 *   - vetClinicsOsm.js       OpenStreetMap import (scripts/import-osm-vets.mjs)
 * Like the health seed, the data files are the source of truth: clinics are inserted or
 * updated by slug, and clinics removed from the files are removed from the database.
 */
import { VetClinic } from '../models/VetClinic.js';
import { vetClinics } from './data/vetClinics.js';
import { vetClinicsPakistan } from './data/vetClinicsPakistan.js';
import { vetClinicsOsm } from './data/vetClinicsOsm.js';

export const allVetClinics = [...vetClinics, ...vetClinicsPakistan, ...vetClinicsOsm];

export async function seedVetClinics() {
  const seen = new Set();
  for (const doc of allVetClinics) {
    if (seen.has(doc.slug)) throw new Error(`Duplicate clinic slug: ${doc.slug}`);
    seen.add(doc.slug);
    await new VetClinic(doc).validate();
  }
  const result = await VetClinic.bulkWrite(
    allVetClinics.map((doc) => ({ replaceOne: { filter: { slug: doc.slug }, replacement: doc, upsert: true } }))
  );
  const removed = await VetClinic.deleteMany({ slug: { $nin: [...seen] } });
  return {
    inserted: result.upsertedCount,
    refreshed: result.matchedCount,
    removed: removed.deletedCount,
    total: allVetClinics.length,
  };
}
