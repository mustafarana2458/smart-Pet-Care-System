/**
 * Account routes, mounted at /api/auth.
 *   POST  /register             create an account and sign in (sets the httpOnly JWT cookie);
 *                               sends a welcome email and an email-verification link
 *   POST  /login                sign in with email + password; sends a "new sign-in" email
 *   POST  /logout               clear the cookie
 *   GET   /me                   the signed-in user (used on page load to restore the session)
 *   PATCH /me/preferences       save appearance settings (theme, accent colour)
 *   POST  /verify-email         confirm the email address with the token from the link (public)
 *   POST  /verify-email/resend  email a fresh 24-hour verification link (signed in)
 *
 * Rate limits per IP (against password guessing and email spam):
 *   login: 20 FAILED attempts per 15 minutes (successful sign-ins are not counted, so normal
 *   use and testing never lock anyone out); register: 20 per 15 minutes;
 *   verify: 30 per 15 minutes; resend: 5 per 15 minutes (plus a 60 s gap per account).
 * Automated tests switch the limits off, except when RATE_LIMIT_IN_TESTS=1 (the limit test).
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import {
  register, login, logout, me, updatePreferences, verifyEmailToken, resendVerification,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateBody } from '../middleware/validate.js';
import { registerSchema, loginSchema, appearanceSchema, verifyEmailSchema } from '../validators/auth.schemas.js';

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
const verifyLimiter = limiter(30);
const resendLimiter = limiter(5);

const router = Router();

router.post('/register', registerLimiter, validateBody(registerSchema), register);
router.post('/login', loginLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.patch('/me/preferences', requireAuth, validateBody(appearanceSchema), updatePreferences);
router.post('/verify-email', verifyLimiter, validateBody(verifyEmailSchema), verifyEmailToken);
router.post('/verify-email/resend', resendLimiter, requireAuth, resendVerification);

export default router;
