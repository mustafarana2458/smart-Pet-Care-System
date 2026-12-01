/**
 * Seeds breed health profiles (run via src/seed/run.js): insert/update by slug, remove profiles
 * no longer in the data files, but never touch profiles an admin edited or deleted
 * (see contentSync.js; `reset: true` restores the files' content).
 * Also verifies that every linked Health Guide topic exists.
 */
import { BreedProfile } from '../models/BreedProfile.js';
import { breedProfiles } from './data/breeds/index.js';
import { healthGuides } from './data/healthGuides.js';
import { syncContent } from './contentSync.js';

export async function seedBreeds({ reset = false } = {}) {
  const guideSlugs = new Set(healthGuides.map((g) => g.slug));
  for (const doc of breedProfiles) {
    for (const issue of doc.healthIssues) {
      if (issue.healthGuideSlug && !guideSlugs.has(issue.healthGuideSlug)) {
        throw new Error(`Breed "${doc.slug}" links to unknown health topic "${issue.healthGuideSlug}"`);
      }
    }
    await new BreedProfile(doc).validate();
  }

  const sync = await syncContent(BreedProfile, breedProfiles, { reset });
  const tiers = breedProfiles.reduce((acc, b) => ({ ...acc, [b.tier]: (acc[b.tier] || 0) + 1 }), {});
  return { ...sync, tiers };
}
