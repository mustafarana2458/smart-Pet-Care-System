import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { listBreeds, matchBreed, getBreed } from '../controllers/breeds.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listBreeds);
router.get('/match', matchBreed); // must come before /:slug
router.get('/:slug', getBreed);

export default router;
