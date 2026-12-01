/**
 * Request body schemas for the auth endpoints.
 * Shared rules: name 2–80 chars, valid email, optional phone, and the password policy of the
 * supervisor SRS FR-1.6 (see passwordProblems). 72 is bcrypt's maximum input length.
 * Sign-in only checks that a password was entered, so accounts created under the older,
 * simpler rules can still sign in.
 */
import { z } from 'zod';

/**
 * Password policy (SRS FR-1.6). Returns the problems as user-facing sentences (empty = OK).
 * The website shows the same rules as a checklist (frontend/src/utils/passwordRules.js).
 */
export function passwordProblems(password) {
  const p = String(password ?? '');
  const problems = [];
  if (p.length < 8) problems.push('Password must be at least 8 characters.');
  if (p.length > 72) problems.push('Password must be at most 72 characters.');
  if (!/[A-Z]/.test(p)) problems.push('Password must contain an uppercase letter (A–Z).');
  if (!/[a-z]/.test(p)) problems.push('Password must contain a lowercase letter (a–z).');
  if (!/[0-9]/.test(p)) problems.push('Password must contain a digit (0–9).');
  if (!/[^A-Za-z0-9\s]/.test(p)) problems.push('Password must contain a special character, e.g. ! @ # $ % ^ & *.');
  if (p !== p.trim()) problems.push('Password must not start or end with a space.');
  return problems;
}

const email = z
  .string({ error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .min(1, 'Email is required.')
  .pipe(z.email('Please enter a valid email address.'));

export const registerSchema = z.object({
  name: z
    .string({ error: 'Full name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80, 'Name must be at most 80 characters.'),
  email,
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long.')
    .regex(/^$|^\+?[0-9\s-]{7,20}$/, 'Please enter a valid phone number (digits, spaces, + or -).')
    .optional()
    .default(''),
  password: z
    .string({ error: 'Password is required.' })
    .superRefine((value, ctx) => {
      const problems = passwordProblems(value);
      // One clear message for the field: the first rule that is not met
      if (problems.length) ctx.addIssue({ code: 'custom', message: problems[0] });
    }),
});

/** Appearance settings (Settings page). Every field is required: the client sends the full set. */
export const appearanceSchema = z.object({
  appearance: z.object({
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Accent must be a colour like #1A2B3C.').transform((v) => v.toLowerCase()),
    theme: z.enum(['light', 'dark', 'darker', 'accent-dark', 'accent-light', 'system']),
    tintEnabled: z.boolean(),
    tint: z.number().int().min(0).max(100),
    fontSize: z.enum(['small', 'normal', 'large']),
    reduceMotion: z.boolean(),
  }).strict(),
}).strict();

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.'),
});

/** Email-verification link token (43 base64url characters when issued). */
export const verifyEmailSchema = z.object({
  token: z
    .string({ error: 'The link is missing its code.' })
    .trim()
    .regex(/^[A-Za-z0-9_-]{20,200}$/, 'This link is not valid.'),
});
