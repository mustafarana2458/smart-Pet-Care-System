/**
 * Account routes, mounted at /api/auth.
 *   POST  /register          create an account and sign in (sets the httpOnly JWT cookie)
 *   POST  /login             sign in with email + password
 *   POST  /logout            clear the cookie
 *   GET   /me                the signed-in user (used on page load to restore the session)
 *   PATCH /me/preferences    save appearance settings (theme, accent colour)
 * Register and login are rate-limited per IP against password guessing.
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { register, login, logout, me, updatePreferences } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { registerSchema, loginSchema, appearanceSchema } from '../validators/auth.schemas.js';

const router = Router();

// Slow down brute-force attempts: 20 login/register requests per 15 minutes per IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
  skip: () => env.NODE_ENV === 'test', // automated tests sign up many users
});

router.post('/register', authLimiter, validateBody(registerSchema), register);
router.post('/login', authLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.patch('/me/preferences', requireAuth, validateBody(appearanceSchema), updatePreferences);

export default router;
