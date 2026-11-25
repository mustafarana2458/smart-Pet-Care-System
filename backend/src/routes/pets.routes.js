/**
 * Pet profiles, mounted at /api/pets (signed-in users only; users only see their own pets).
 * Create and update accept multipart form data with an optional photo.
 *   GET    /       my pets
 *   POST   /       add a pet
 *   GET    /:id    one pet
 *   PUT    /:id    edit a pet (new photo, or removePhoto=true)
 *   DELETE /:id    delete a pet and its photo
 */
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { singleImage } from '../middleware/upload.js';
import { petSchema } from '../validators/pet.schemas.js';
import { listPets, getPet, createPet, updatePet, deletePet } from '../controllers/pets.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', listPets);
router.post('/', singleImage('photo'), validateBody(petSchema), createPet);
router.get('/:id', getPet);
router.put('/:id', singleImage('photo'), validateBody(petSchema), updatePet);
router.delete('/:id', deletePet);

export default router;
