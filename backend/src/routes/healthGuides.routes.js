/**
 * Health guide articles, mounted at /api/health-guides (signed-in users only).
 * Content is loaded into MongoDB by `npm run seed` from seed/data/healthGuides.js.
 *   GET /              list topics (filter by species, category, search text or slugs)
 *   GET /categories    number of topics per category
 *   GET /:slug         one topic
 */
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listGuides, categoryCounts, getGuide } from '../controllers/healthGuides.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listGuides);
router.get('/categories', categoryCounts);
router.get('/:slug', getGuide);

export default router;
