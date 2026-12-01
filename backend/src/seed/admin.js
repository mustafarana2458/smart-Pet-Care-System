/**
 * Creates the Admin Panel account, or resets its password (report NFR-11: one authorized
 * administrator). Runs as part of `npm run seed`, or alone with `npm run seed:admin`.
 * Email, password and name come from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME in backend/.env
 * (defaults: admin@smartpetcare.test / Admin@1234, for the demo).
 * An existing ordinary account with that email is never turned into an admin.
 */
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { passwordProblems } from '../validators/auth.schemas.js';

export async function seedAdmin() {
  const problems = passwordProblems(env.ADMIN_PASSWORD);
  if (problems.length) {
    throw new Error(`ADMIN_PASSWORD in backend/.env is not strong enough: ${problems.join(' ')}`);
  }

  const passwordHash = await User.hashPassword(env.ADMIN_PASSWORD);
  const existing = await User.findOne({ email: env.ADMIN_EMAIL });
  if (existing && existing.role !== 'admin') {
    throw new Error(`${env.ADMIN_EMAIL} already belongs to an ordinary account. Choose another ADMIN_EMAIL in backend/.env.`);
  }
  if (existing) {
    existing.set({ passwordHash, emailVerified: true });
    await existing.save();
    return { email: env.ADMIN_EMAIL, created: false };
  }
  await User.create({
    name: env.ADMIN_NAME,
    email: env.ADMIN_EMAIL,
    passwordHash,
    role: 'admin',
    emailVerified: true, // the demo address cannot receive mail
  });
  return { email: env.ADMIN_EMAIL, created: true };
}
