/**
 * Authentication: register, login, logout, current user.
 * Sessions are a 7-day JWT stored in an httpOnly cookie (see utils/jwt.js).
 */
import { User } from '../models/User.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';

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
  const user = await User.create({ name, email, phone, passwordHash });

  setAuthCookie(res, signToken(user));
  res.status(201).json({ user: user.toPublicJSON() });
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
  res.json({ user: user.toPublicJSON() });
});

/** POST /api/auth/logout */
export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out.' });
};

/** GET /api/auth/me (protected) */
/** PATCH /api/auth/me/preferences: save display settings (body checked by appearanceSchema). */
export const updatePreferences = asyncHandler(async (req, res) => {
  req.user.set('preferences.appearance', req.body.appearance);
  await req.user.save();
  res.json({ user: req.user.toPublicJSON() });
});

export const me = (req, res) => {
  res.json({ user: req.user.toPublicJSON() });
};
