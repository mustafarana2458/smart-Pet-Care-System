/**
 * Breed health profiles (read-only).
 *   GET /api/breeds?species=dog|cat&q=lab          → list for the breed picker / browser
 *   GET /api/breeds/match?name=German%20Shepherd&species=dog&lowConfidence=true
 *        → { profile, mixedProfile } used by detection results and pet profiles
 *   GET /api/breeds/:slug                           → full profile
 */
import { BreedProfile } from '../models/BreedProfile.js';
import { findBreedProfile, mixedProfileFor } from '../services/breedMatch.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TIER_ORDER = { full: 0, short: 1, basic: 2 };

function speciesParam(species) {
  if (!species || species === 'all') return undefined;
  if (!['dog', 'cat'].includes(species)) throw new HttpError(400, 'species must be "dog", "cat" or "all".');
  return species;
}

export const listBreeds = asyncHandler(async (req, res) => {
  const species = speciesParam(req.query.species);
  const filter = species ? { species } : {};
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { aliases: rx }];
  }
  const breeds = await BreedProfile.find(filter);
  // Mixed profiles first, then detailed profiles, then alphabetical
  breeds.sort((a, b) => (b.isMixed - a.isMixed) || (TIER_ORDER[a.tier] - TIER_ORDER[b.tier]) || a.name.localeCompare(b.name));
  res.json({ breeds: breeds.map((b) => b.toSummaryJSON()) });
});

export const matchBreed = asyncHandler(async (req, res) => {
  const species = speciesParam(req.query.species);
  const lowConfidence = req.query.lowConfidence === 'true';
  const profile = await findBreedProfile(req.query.name, species);
  // Mixed guidance is shown for low-confidence results, or when no profile matches
  const mixed = species && (lowConfidence || !profile) ? await mixedProfileFor(species) : null;
  res.json({
    profile: profile ? profile.toDetailJSON() : null,
    mixedProfile: mixed && mixed.slug !== profile?.slug ? mixed.toDetailJSON() : null,
  });
});

export const getBreed = asyncHandler(async (req, res) => {
  const breed = await BreedProfile.findOne({ slug: String(req.params.slug).toLowerCase() });
  if (!breed) throw new HttpError(404, 'Breed profile not found.');
  res.json({ breed: breed.toDetailJSON() });
});
