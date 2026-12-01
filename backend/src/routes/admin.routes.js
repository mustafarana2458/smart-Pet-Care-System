/**
 * Admin Panel routes, mounted at /api/admin. EVERY route requires a signed-in admin
 * (report NFR-11): not signed in → 401, signed in without the admin role → 403.
 *   GET    /overview                      system reports (totals, last 30 days)
 *   GET    /users  ?q=&page=              list / search users
 *   GET    /users/:id                     one user with pets and activity
 *   DELETE /users/:id                     delete an ordinary user and their data
 *   GET    /breeds ?q=&species=           breed profiles
 *   GET    /breeds/:slug                  one profile for editing
 *   PUT    /breeds/:slug                  save edits
 *   DELETE /breeds/:slug                  delete an outdated profile
 *   GET    /health-guides ?q=&category=   health topics
 *   GET    /health-guides/:slug           one topic for editing
 *   PUT    /health-guides/:slug           save edits
 *   DELETE /health-guides/:slug           remove an outdated topic
 *   GET    /diet-rules                    current rules + version history
 *   PUT    /diet-rules                    save rules as a new version
 *   POST   /diet-rules/restore            restore a previous version (0 = original values)
 */
import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateBody } from '../middleware/validate.js';
import {
  overview, listUsers, getUser, deleteUser,
  listBreeds, getBreedForEdit, updateBreed, deleteBreed,
  listHealthGuides, getHealthGuideForEdit, updateHealthGuide, deleteHealthGuide,
  getDietRules, updateDietRules, restoreDietRules,
} from '../controllers/admin.controller.js';
import { breedUpdateSchema, healthGuideUpdateSchema, dietRulesSchema, dietRulesRestoreSchema } from '../validators/admin.schemas.js';

const router = Router();

// One gate for the whole router: nothing below runs for non-admins
router.use(requireAuth, requireRole('admin'));

router.get('/overview', overview);

router.get('/users', listUsers);
router.get('/users/:id', getUser);
router.delete('/users/:id', deleteUser);

router.get('/breeds', listBreeds);
router.get('/breeds/:slug', getBreedForEdit);
router.put('/breeds/:slug', validateBody(breedUpdateSchema), updateBreed);
router.delete('/breeds/:slug', deleteBreed);

router.get('/health-guides', listHealthGuides);
router.get('/health-guides/:slug', getHealthGuideForEdit);
router.put('/health-guides/:slug', validateBody(healthGuideUpdateSchema), updateHealthGuide);
router.delete('/health-guides/:slug', deleteHealthGuide);

router.get('/diet-rules', getDietRules);
router.put('/diet-rules', validateBody(dietRulesSchema), updateDietRules);
router.post('/diet-rules/restore', validateBody(dietRulesRestoreSchema), restoreDietRules);

export default router;
