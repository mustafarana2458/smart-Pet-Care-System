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
