/**
 * Seed runner.
 *   npm run seed            → all seeds
 *   npm run seed:health     → health guidance only
 *   npm run seed:vets       → vet clinics (all of Pakistan) only
 *   npm run seed:breeds     → breed health profiles only
 *   npm run seed:admin      → create the admin account / reset its password only
 *   add "-- --reset" to restore the original health and breed content, replacing changes
 *   made in the Admin Panel (without it, admin-edited and admin-deleted items are kept).
 * Uses MONGO_URI from backend/.env. Safe to run repeatedly.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import { HealthGuide } from '../models/HealthGuide.js';
import { seedHealthGuides } from './seedHealthGuides.js';
import { VetClinic } from '../models/VetClinic.js';
import { seedVetClinics } from './seedVetClinics.js';
import { BreedProfile } from '../models/BreedProfile.js';
import { seedBreeds } from './seedBreeds.js';
import { seedAdmin } from './admin.js';

const args = process.argv.slice(2);
const reset = args.includes('--reset');
const kept = (r) => (r.kept ? `, ${r.kept} kept as changed in the Admin Panel` : '');

const SEEDS = {
  health: async () => {
    await HealthGuide.syncIndexes();
    const r = await seedHealthGuides({ reset });
    return `Health guides: ${r.total} topics (${r.inserted} new, ${r.refreshed} refreshed, ${r.removed} removed${kept(r)})`;
  },
  vets: async () => {
    await VetClinic.syncIndexes(); // creates the 2dsphere index used for "nearest to me"
    const r = await seedVetClinics();
    return `Vet clinics: ${r.total} clinics (${r.inserted} new, ${r.refreshed} refreshed, ${r.removed} removed)`;
  },
  breeds: async () => {
    await BreedProfile.syncIndexes();
    const r = await seedBreeds({ reset });
    const tiers = Object.entries(r.tiers).map(([t, n]) => `${n} ${t}`).join(', ');
    return `Breed profiles: ${r.total} (${tiers}; ${r.inserted} new, ${r.refreshed} refreshed, ${r.removed} removed${kept(r)})`;
  },
  admin: async () => {
    const r = await seedAdmin();
    return `Admin account: ${r.email} (${r.created ? 'created' : 'password reset from backend/.env'})`;
  },
};

const requested = args.filter((a) => !a.startsWith('--'));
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
