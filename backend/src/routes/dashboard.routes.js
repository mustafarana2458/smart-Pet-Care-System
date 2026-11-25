/**
 * Dashboard summary, mounted at /api/dashboard (signed-in users only).
 *   GET /summary     counts and recent items shown on the dashboard page
 */
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { getSummary } from '../controllers/dashboard.controller.js';

const router = Router();

router.get('/summary', requireAuth, getSummary);

export default router;
