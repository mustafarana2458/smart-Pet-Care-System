/**
 * Finds the breed profile for a breed name coming from the AI, a pet profile or user input.
 * Matching order: exact AI label (current or pre-Phase-6 name) → profile name → alias,
 * all case-insensitive. Returns null when nothing matches (the app then shows species guidance).
 */
import { BreedProfile } from '../models/BreedProfile.js';
import { LEGACY_AI_NAMES } from '../seed/data/breeds/legacyNames.js';

const exactCI = (s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

/** Normalise free text: trim, collapse spaces, drop a trailing "dog"/"cat" word typed by users. */
function clean(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').replace(/\s+(dog|cat)$/i, '');
}

export async function findBreedProfile(name, species) {
  const raw = clean(name);
  if (!raw) return null;
  const current = LEGACY_AI_NAMES[raw] || raw;
  const speciesFilter = species ? { species } : {};

  const rx = exactCI(current);
  return BreedProfile.findOne({
    ...speciesFilter,
    $or: [{ aiLabels: rx }, { name: rx }, { aliases: rx }, { slug: current.toLowerCase() }],
  });
}

/** Profile for a mixed / local animal of the given species. */
export function mixedProfileFor(species) {
  return BreedProfile.findOne({ slug: species === 'cat' ? 'mixed-cat' : 'mixed-dog' });
}
