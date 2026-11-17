/**
 * Health guidance (read-only).
 *   GET /api/health-guides?species=dog|cat&category=...&q=...&slugs=a,b
 *   GET /api/health-guides/categories?species=dog|cat
 *   GET /api/health-guides/:slug
 */
import { HealthGuide, HEALTH_CATEGORIES, HEALTH_SPECIES, SEVERITY_ORDER } from '../models/HealthGuide.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

const MAX_QUERY_LENGTH = 60;

/** Escape user input before using it in a regular expression. */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function speciesFilter(species) {
  if (species === undefined || species === '' || species === 'all') return {};
  if (!HEALTH_SPECIES.includes(species)) throw new HttpError(400, 'species must be "dog", "cat" or "all".');
  return { species };
}

/** Sort: emergencies first, then serious, ..., then alphabetically. */
const bySeverityThenTitle = (a, b) =>
  SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.title.localeCompare(b.title);

export const listGuides = asyncHandler(async (req, res) => {
  const { species, category, q, slugs } = req.query;
  const filter = { ...speciesFilter(species) };

  if (category && category !== 'all') {
    if (!HEALTH_CATEGORIES.includes(category)) throw new HttpError(400, 'Unknown category.');
    filter.category = category;
  }

  if (slugs) {
    filter.slug = { $in: String(slugs).split(',').map((s) => s.trim().toLowerCase()).slice(0, 20) };
  }

  // Partial, case-insensitive search across the main text fields (works while typing)
  const term = typeof q === 'string' ? q.trim().slice(0, MAX_QUERY_LENGTH) : '';
  if (term) {
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = [{ title: rx }, { summary: rx }, { tags: rx }, { symptoms: rx }, { causes: rx }];
  }

  const guides = await HealthGuide.find(filter);
  res.json({ guides: guides.sort(bySeverityThenTitle).map((g) => g.toSummaryJSON()) });
});

export const categoryCounts = asyncHandler(async (req, res) => {
  const rows = await HealthGuide.aggregate([
    { $match: speciesFilter(req.query.species) },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(HEALTH_CATEGORIES.map((c) => [c, 0]));
  for (const r of rows) counts[r._id] = r.count;
  res.json({ total: rows.reduce((n, r) => n + r.count, 0), counts });
});

export const getGuide = asyncHandler(async (req, res) => {
  const guide = await HealthGuide.findOne({ slug: String(req.params.slug).toLowerCase() });
  if (!guide) throw new HttpError(404, 'Health topic not found.');
  res.json({ guide: guide.toDetailJSON() });
});
