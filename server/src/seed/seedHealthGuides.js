/**
 * Seeds the health guidance content into MongoDB (run via src/seed/run.js).
 *
 * The seed file is the single source of truth:
 *   - topics in the file are inserted, or updated if they already exist (matched by slug)
 *   - topics no longer in the file are removed
 * Safe to run any number of times.
 */
import { HealthGuide } from '../models/HealthGuide.js';
import { healthGuides } from './data/healthGuides.js';

export async function seedHealthGuides() {
  // Validate every topic against the schema before touching the database
  for (const doc of healthGuides) {
    await new HealthGuide(doc).validate();
  }

  const ops = healthGuides.map((doc) => ({
    replaceOne: { filter: { slug: doc.slug }, replacement: doc, upsert: true },
  }));
  const result = await HealthGuide.bulkWrite(ops);
  const removed = await HealthGuide.deleteMany({ slug: { $nin: healthGuides.map((d) => d.slug) } });

  return {
    inserted: result.upsertedCount,
    refreshed: result.matchedCount, // existing topics overwritten with the file's content
    removed: removed.deletedCount,
    total: healthGuides.length,
  };
}
