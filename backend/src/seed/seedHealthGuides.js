/**
 * Seeds the health guidance content into MongoDB (run via src/seed/run.js).
 *
 * The seed file is the source of truth, except for topics an admin edited or deleted in the
 * Admin Panel, which are left as they are (see contentSync.js):
 *   - topics in the file are inserted, or updated if they already exist (matched by slug)
 *   - topics no longer in the file are removed
 * `reset: true` (npm run seed -- --reset) restores the file's content everywhere.
 * Safe to run any number of times.
 */
import { HealthGuide } from '../models/HealthGuide.js';
import { healthGuides } from './data/healthGuides.js';
import { syncContent } from './contentSync.js';

export async function seedHealthGuides({ reset = false } = {}) {
  // Validate every topic against the schema before touching the database
  for (const doc of healthGuides) {
    await new HealthGuide(doc).validate();
  }

  return syncContent(HealthGuide, healthGuides, { reset });
}
