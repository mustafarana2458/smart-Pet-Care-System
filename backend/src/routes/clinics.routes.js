/**
 * Vet clinics from our own database, mounted at /api/clinics (signed-in users only).
 *   GET /            clinics, filtered by city, area, search text or distance from the user
 *   GET /areas       areas inside a city (for the area dropdown)
 *   GET /cities      cities that have clinics (for the city dropdown)
 */
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listClinics, listAreas, listCities } from '../controllers/clinics.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listClinics);
router.get('/areas', listAreas);
router.get('/cities', listCities);

export default router;
