/**
 * Breed health profiles, mounted at /api/breeds (signed-in users only).
 *   GET /            list breeds (optionally filtered by species)
 *   GET /match       find the profile for a breed name, e.g. the AI result or a pet's breed
 *   GET /:slug       one breed profile
 */
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listBreeds, matchBreed, getBreed } from '../controllers/breeds.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listBreeds);
router.get('/match', matchBreed); // must come before /:slug
router.get('/:slug', getBreed);

export default router;
