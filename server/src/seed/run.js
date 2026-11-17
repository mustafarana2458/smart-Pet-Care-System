/**
 * Seed runner.
 *   npm run seed            → all seeds
 *   npm run seed:health     → health guidance only
 * Uses MONGO_URI from server/.env. Safe to run repeatedly.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { HealthGuide } from '../models/HealthGuide.js';
import { seedHealthGuides } from './seedHealthGuides.js';

const SEEDS = {
  health: async () => {
    await HealthGuide.syncIndexes();
    const r = await seedHealthGuides();
    return `Health guides: ${r.total} topics (${r.inserted} new, ${r.refreshed} refreshed, ${r.removed} removed)`;
  },
};

const requested = process.argv.slice(2);
const names = requested.length ? requested : Object.keys(SEEDS);
const unknown = names.filter((n) => !SEEDS[n]);
if (unknown.length) {
  console.error(`[seed] Unknown seed(s): ${unknown.join(', ')}. Available: ${Object.keys(SEEDS).join(', ')}`);
  process.exit(1);
}

let exitCode = 0;
try {
  await connectDB();
  for (const name of names) console.log(`[seed] ${await SEEDS[name]()}`);
} catch (err) {
  console.error(`[seed] Failed: ${err.message}`);
  exitCode = 1;
} finally {
  await disconnectDB().catch(() => {});
}
process.exit(exitCode);
