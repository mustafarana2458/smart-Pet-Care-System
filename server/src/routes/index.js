/**
 * API router: every feature module mounts its routes here under /api.
 * Upcoming phases add: /pets, /detections, /health-guides, /clinics
 * (and, if the client confirms, /diet and /admin).
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';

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

export default router;
