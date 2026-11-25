/**
 * AI breed detection, mounted at /api/detections (signed-in users only).
 * The photo is forwarded to the Python AI model service (ai-model/) and the result is saved.
 *   GET    /status            is the AI service ready, loading, failing or offline?
 *   GET    /                  detection history (paged)
 *   POST   /                  upload a photo and detect the breed (rate-limited)
 *   DELETE /:id               delete a detection
 *   POST   /:id/apply         copy the detected breed onto an existing pet
 *   POST   /:id/create-pet    create a new pet from a detection
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { singleImage } from '../middleware/upload.js';
import { petSchema } from '../validators/pet.schemas.js';
import {
  getStatus, createDetection, listDetections, deleteDetection, applyToPet, createPetFromDetection,
} from '../controllers/detections.controller.js';

const router = Router();

router.use(requireAuth);

// AI inference is CPU-heavy: limit each IP to 30 detections per 5 minutes.
const detectLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many detections in a short time. Please wait a few minutes.' },
});

router.get('/status', getStatus);
router.get('/', listDetections);
router.post('/', detectLimiter, singleImage('image'), createDetection);
router.delete('/:id', deleteDetection);
router.post('/:id/apply', applyToPet);
router.post('/:id/create-pet', singleImage('photo'), validateBody(petSchema), createPetFromDetection);

export default router;
