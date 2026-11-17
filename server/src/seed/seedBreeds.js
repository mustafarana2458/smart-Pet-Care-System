/**
 * Seeds breed health profiles (run via src/seed/run.js). Same approach as the other seeds:
 * insert/update by slug, remove profiles no longer in the data files.
 * Also verifies that every linked Health Guide topic exists.
 */
import { BreedProfile } from '../models/BreedProfile.js';
import { breedProfiles } from './data/breeds/index.js';
import { healthGuides } from './data/healthGuides.js';

export async function seedBreeds() {
  const guideSlugs = new Set(healthGuides.map((g) => g.slug));
  for (const doc of breedProfiles) {
    for (const issue of doc.healthIssues) {
      if (issue.healthGuideSlug && !guideSlugs.has(issue.healthGuideSlug)) {
        throw new Error(`Breed "${doc.slug}" links to unknown health topic "${issue.healthGuideSlug}"`);
      }
    }
    await new BreedProfile(doc).validate();
  }

  const result = await BreedProfile.bulkWrite(
    breedProfiles.map((doc) => ({ replaceOne: { filter: { slug: doc.slug }, replacement: doc, upsert: true } }))
  );
  const removed = await BreedProfile.deleteMany({ slug: { $nin: breedProfiles.map((d) => d.slug) } });
  const tiers = breedProfiles.reduce((acc, b) => ({ ...acc, [b.tier]: (acc[b.tier] || 0) + 1 }), {});
  return {
    inserted: result.upsertedCount,
    refreshed: result.matchedCount,
    removed: removed.deletedCount,
    total: breedProfiles.length,
    tiers,
  };
}
