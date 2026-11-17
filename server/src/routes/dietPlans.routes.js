import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { createDietPlanSchema } from '../validators/diet.schemas.js';
import { createPlan, listPlans, latestPlan, getPlan, deletePlan } from '../controllers/dietPlans.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/', validateBody(createDietPlanSchema), createPlan);
router.get('/', listPlans);
router.get('/latest', latestPlan); // before /:id
router.get('/:id', getPlan);
router.delete('/:id', deletePlan);

export default router;
