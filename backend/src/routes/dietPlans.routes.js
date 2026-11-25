/**
 * Diet plans, mounted at /api/diet-plans (signed-in users only).
 * The calorie and portion maths lives in services/diet/.
 *   POST   /          calculate and save a plan for a pet
 *   GET    /          all plans (optionally for one pet: ?petId=)
 *   GET    /latest    newest plan for a pet
 *   GET    /:id       one plan
 *   DELETE /:id       delete a plan
 */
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
