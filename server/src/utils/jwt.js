/**
 * JWT helpers + the auth cookie configuration.
 * The token lives in an httpOnly cookie so page scripts can never read it.
 */
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE = 'spc_token';

/** Convert "7d" / "12h" / "30m" / "3600" (seconds) to milliseconds for the cookie maxAge. */
function durationToMs(value) {
  const match = /^(\d+)\s*([smhd]?)$/i.exec(String(value).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const factor = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit];
  return n * factor;
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/** Returns the decoded payload, or throws if the token is invalid/expired. */
export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE, token, { ...baseCookieOptions(), maxAge: durationToMs(env.JWT_EXPIRES_IN) });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, baseCookieOptions());
}
