/**
 * Account emails used by the auth controller: welcome, email verification and sign-in alerts,
 * plus the verification-token helpers.
 *
 * Verification tokens: 32 random bytes sent in the link; only their SHA-256 hash is stored,
 * so a database leak does not reveal usable links. A link works once, for 24 hours.
 */
import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { sendMail } from './mailer.js';
import { describeDevice } from './device.js';
import { welcomeEmail, verifyEmail, signInAlertEmail } from './templates.js';

export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
/** Minimum gap between two verification emails for the same account. */
export const RESEND_GAP_MS = 60 * 1000;

export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

/**
 * Give the user a fresh verification token (replacing any older link) and return the plain
 * token for the email. The caller saves the user document.
 */
export function issueVerificationToken(user, now = new Date()) {
  const token = crypto.randomBytes(32).toString('base64url');
  user.emailVerifyTokenHash = hashToken(token);
  user.emailVerifyExpires = new Date(now.getTime() + VERIFY_TTL_MS);
  user.emailVerifySentAt = now;
  return token;
}

export const verificationUrl = (token) => `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;

export function sendWelcome(user) {
  return sendMail({ to: user.email, ...welcomeEmail({ name: user.name }) });
}

export function sendVerification(user, token) {
  return sendMail({ to: user.email, ...verifyEmail({ name: user.name, url: verificationUrl(token) }) });
}

export function sendSignInAlert(user, { userAgent, when = new Date() } = {}) {
  return sendMail({ to: user.email, ...signInAlertEmail({ name: user.name, when, device: describeDevice(userAgent) }) });
}
