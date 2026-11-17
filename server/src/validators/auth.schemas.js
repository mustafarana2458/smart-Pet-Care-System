/**
 * Request body schemas for the auth endpoints.
 * Shared rules: name 2–80 chars, valid email, password 8–72 chars with a letter and a number
 * (72 is bcrypt's maximum input length), optional phone.
 */
import { z } from 'zod';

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
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be at most 72 characters.')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.'),
});
