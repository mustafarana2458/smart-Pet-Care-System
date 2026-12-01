/**
 * Authentication: register, login, logout, current user, email verification.
 * Sessions are a 7-day JWT stored in an httpOnly cookie (see utils/jwt.js).
 *
 * Emails (welcome + verification link on sign-up, alert on every sign-in) are sent AFTER the
 * response, in the background: a slow or failing Gmail never delays or breaks signing in.
 * Verification is "soft": unverified users can use the app and see a reminder banner.
 */
import { User } from '../models/User.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';
import { isEmailConfigured, sendInBackground } from '../services/email/mailer.js';
import {
  RESEND_GAP_MS, hashToken, issueVerificationToken, sendSignInAlert, sendVerification, sendWelcome,
} from '../services/email/accountEmails.js';

/** Extra facts the browser needs about the server (e.g. hide the verify banner if email is off). */
const features = () => ({ email: isEmailConfigured() });

/** POST /api/auth/register */
export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const exists = await User.exists({ email });
  if (exists) {
    throw new HttpError(409, 'An account with this email already exists.', {
      errors: { email: 'An account with this email already exists.' },
    });
  }

  const passwordHash = await User.hashPassword(password);
  const user = new User({ name, email, phone, passwordHash });
  const token = issueVerificationToken(user);
  await user.save();

  setAuthCookie(res, signToken(user));
  res.status(201).json({ user: user.toPublicJSON(), features: features() });

  sendInBackground(async () => {
    await sendWelcome(user);
    await sendVerification(user, token);
  });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for "no such user" and "wrong password" so emails can't be probed.
  if (!user || !(await user.verifyPassword(password))) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  setAuthCookie(res, signToken(user));
  res.json({ user: user.toPublicJSON(), features: features() });

  const userAgent = req.get('user-agent');
  sendInBackground(() => sendSignInAlert(user, { userAgent, when: new Date() }));
});

/** POST /api/auth/logout */
export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out.' });
};

/** GET /api/auth/me (protected) */
export const me = (req, res) => {
  res.json({ user: req.user.toPublicJSON(), features: features() });
};

/** PATCH /api/auth/me/preferences: save display settings (body checked by appearanceSchema). */
export const updatePreferences = asyncHandler(async (req, res) => {
  req.user.set('preferences.appearance', req.body.appearance);
  await req.user.save();
  res.json({ user: req.user.toPublicJSON() });
});

/**
 * POST /api/auth/verify-email  { token }
 * Public: the link may be opened on another device or browser where the user is not signed in.
 */
export const verifyEmailToken = asyncHandler(async (req, res) => {
  const user = await User.findOne({ emailVerifyTokenHash: hashToken(req.body.token) })
    .select('+emailVerifyTokenHash +emailVerifyExpires');
  if (!user) {
    throw new HttpError(400, 'This link is not valid or has already been used.', { code: 'LINK_INVALID' });
  }
  if (!user.emailVerifyExpires || user.emailVerifyExpires.getTime() < Date.now()) {
    throw new HttpError(410, 'This link has expired. Sign in and choose "Resend link" to get a new one.', { code: 'LINK_EXPIRED' });
  }

  user.emailVerified = true;
  user.emailVerifyTokenHash = undefined;
  user.emailVerifyExpires = undefined;
  await user.save();
  res.json({ message: 'Your email address is confirmed.', email: user.email });
});

/** POST /api/auth/verify-email/resend (protected): send a fresh 24-hour link. */
export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+emailVerifySentAt');
  if (user.emailVerified) return res.json({ message: 'Your email address is already confirmed.', alreadyVerified: true });

  if (!isEmailConfigured()) {
    throw new HttpError(503, 'Emails are not set up on this server yet, so a link cannot be sent.', { code: 'EMAIL_OFF' });
  }
  const since = user.emailVerifySentAt ? Date.now() - user.emailVerifySentAt.getTime() : Infinity;
  if (since < RESEND_GAP_MS) {
    const wait = Math.ceil((RESEND_GAP_MS - since) / 1000);
    res.set('Retry-After', String(wait));
    throw new HttpError(429, `A link was just sent. You can ask for another in ${wait} seconds.`, { code: 'TOO_SOON', retryAfter: wait });
  }

  const token = issueVerificationToken(user);
  await user.save();
  // The user is waiting for this one, so send it now and report the result
  const result = await sendVerification(user, token);
  if (!result.sent) {
    throw new HttpError(502, 'The email could not be sent right now. Please try again later.', { code: 'SEND_FAILED' });
  }
  res.json({ message: `A new link was sent to ${user.email}. It works for 24 hours.` });
});
