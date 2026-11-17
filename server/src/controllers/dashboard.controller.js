/**
 * Dashboard summary for the signed-in user. Everything is computed from real data.
 * Phase 3 adds the breed-detection count here.
 */
import { Pet } from '../models/Pet.js';
import { asyncHandler } from '../utils/httpError.js';

const RECENT_PETS_LIMIT = 6;

/** GET /api/dashboard/summary */
export const getSummary = asyncHandler(async (req, res) => {
  const owner = req.user._id;

  const [countsByType, recentPets] = await Promise.all([
    Pet.aggregate([{ $match: { owner } }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
    Pet.find({ owner }).sort({ createdAt: -1 }).limit(RECENT_PETS_LIMIT),
  ]);

  const counts = Object.fromEntries(countsByType.map((c) => [c._id, c.count]));
  const dogs = counts.dog || 0;
  const cats = counts.cat || 0;

  res.json({
    stats: { totalPets: dogs + cats, dogs, cats },
    recentPets: recentPets.map((p) => p.toPublicJSON()),
  });
});
