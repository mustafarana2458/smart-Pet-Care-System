/**
 * Dashboard summary for the signed-in user. Everything is computed from real data.
 */
import { Pet } from '../models/Pet.js';
import { Detection } from '../models/Detection.js';
import { DietPlan } from '../models/DietPlan.js';
import { asyncHandler } from '../utils/httpError.js';

const RECENT_PETS_LIMIT = 6;

/** GET /api/dashboard/summary */
export const getSummary = asyncHandler(async (req, res) => {
  const owner = req.user._id;

  const [countsByType, recentPets, detections, petsWithPlan] = await Promise.all([
    Pet.aggregate([{ $match: { owner } }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
    Pet.find({ owner }).sort({ createdAt: -1 }).limit(RECENT_PETS_LIMIT),
    Detection.countDocuments({ owner }),
    DietPlan.distinct('pet', { owner }), // pets that have at least one diet plan
  ]);

  const counts = Object.fromEntries(countsByType.map((c) => [c._id, c.count]));
  const dogs = counts.dog || 0;
  const cats = counts.cat || 0;

  res.json({
    stats: { totalPets: dogs + cats, dogs, cats, detections, dietPlans: petsWithPlan.length },
    recentPets: recentPets.map((p) => p.toPublicJSON()),
  });
});
