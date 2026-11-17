import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listGuides, categoryCounts, getGuide } from '../controllers/healthGuides.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listGuides);
router.get('/categories', categoryCounts);
router.get('/:slug', getGuide);

export default router;
