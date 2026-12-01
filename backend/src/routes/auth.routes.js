/**
 * Account routes, mounted at /api/auth.
 *   POST  /register          create an account and sign in (sets the httpOnly JWT cookie)
 *   POST  /login             sign in with email + password
 *   POST  /logout            clear the cookie
 *   GET   /me                the signed-in user (used on page load to restore the session)
 *   PATCH /me/preferences    save appearance settings (theme, accent colour)
 * Register and login are rate-limited per IP against password guessing: login allows 20 FAILED
 * attempts per 15 minutes (successful sign-ins are not counted, so normal use and testing never
 * lock anyone out); register allows 20 per 15 minutes.
 * Automated tests switch the limits off, except when RATE_LIMIT_IN_TESTS=1 (the limit test).
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { register, login, logout, me, updatePreferences } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { registerSchema, loginSchema, appearanceSchema } from '../validators/auth.schemas.js';

const router = Router();

const limiter = (limit, extra = {}) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please wait a few minutes and try again.' },
  skip: () => env.NODE_ENV === 'test' && process.env.RATE_LIMIT_IN_TESTS !== '1',
  ...extra,
});

const loginLimiter = limiter(20, { skipSuccessfulRequests: true });
const registerLimiter = limiter(20);

router.post('/register', registerLimiter, validateBody(registerSchema), register);
router.post('/login', loginLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.patch('/me/preferences', requireAuth, validateBody(appearanceSchema), updatePreferences);

export default router;
