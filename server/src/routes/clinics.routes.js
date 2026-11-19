import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listClinics, listAreas, listCities } from '../controllers/clinics.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listClinics);
router.get('/areas', listAreas);
router.get('/cities', listCities);

export default router;
