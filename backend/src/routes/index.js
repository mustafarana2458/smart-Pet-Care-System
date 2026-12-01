/**
 * API router: every feature module mounts its routes here under /api.
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import petRoutes from './pets.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import detectionRoutes from './detections.routes.js';
import healthGuideRoutes from './healthGuides.routes.js';
import clinicRoutes from './clinics.routes.js';
import breedRoutes from './breeds.routes.js';
import dietPlanRoutes from './dietPlans.routes.js';
import mapRoutes from './map.routes.js';
import geoRoutes from './geo.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

/** GET /api/health: liveness + database status (useful for hosting health checks). */
router.get('/health', (_req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    database: dbStates[mongoose.connection.readyState] ?? 'unknown',
    time: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/pets', petRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/detections', detectionRoutes);
router.use('/health-guides', healthGuideRoutes);
router.use('/clinics', clinicRoutes);
router.use('/breeds', breedRoutes);
router.use('/diet-plans', dietPlanRoutes);
router.use('/map', mapRoutes);
router.use('/geo', geoRoutes);
router.use('/admin', adminRoutes); // Admin Panel: admins only (see admin.routes.js)

export default router;
