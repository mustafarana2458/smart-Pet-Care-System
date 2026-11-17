/**
 * Protects a route: requires a valid JWT in the auth cookie
 * (or an "Authorization: Bearer <token>" header, useful for API tools/tests).
 * On success, `req.user` holds the current user document.
 */
import { User } from '../models/User.js';
import { AUTH_COOKIE, verifyToken } from '../utils/jwt.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

function extractToken(req) {
  const fromCookie = req.cookies?.[AUTH_COOKIE];
  if (fromCookie) return fromCookie;
  const header = req.get('authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw new HttpError(401, 'Please sign in to continue.');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }

  // Re-load the user so deleted accounts or changed roles take effect immediately.
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Account not found. Please sign in again.');

  req.user = user;
  next();
});
