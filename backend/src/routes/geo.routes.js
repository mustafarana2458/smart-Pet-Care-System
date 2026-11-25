/**
 * Vet Locator map helpers (signed-in users only).
 *   GET /api/geo/google-config        -> { enabled, apiKey, mapId }
 *       The Google Maps browser key for the "Google Map" mode. It is a browser key by design
 *       (the Maps JavaScript API runs in the browser); its protection is the HTTP-referrer and
 *       API restriction set in Google Cloud Console, see README "Google Maps key".
 *   GET /api/geo/geocode?q=Valencia Lahore  -> { result: { name, lat, lng } | null }   (OpenStreetMap)
 *   GET /api/geo/route?from=lat,lng&to=lat,lng -> { distanceMeters, durationSeconds, coordinates }  (OSRM)
 */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/requireAuth.js';
import { env } from '../config/env.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { geocode, route } from '../services/geo.js';

const router = Router();
router.use(requireAuth);

// The free services behind these routes have fair-use limits: cap each user's requests
const geoLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many map searches. Please wait a minute and try again.' },
});

router.get('/google-config', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(env.GOOGLE_KEY
    ? { enabled: true, apiKey: env.GOOGLE_KEY, mapId: env.GOOGLE_MAPS_MAP_ID }
    : { enabled: false });
});

router.get('/geocode', geoLimiter, asyncHandler(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2) throw new HttpError(400, 'Type at least 2 characters of an area name.');
  res.json({ result: await geocode(q) });
}));

/** "31.52,74.35" -> { lat, lng } */
function parsePoint(value, name) {
  const [lat, lng] = String(value ?? '').split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new HttpError(400, `Invalid ${name}: use "lat,lng".`);
  }
  return { lat, lng };
}

router.get('/route', geoLimiter, asyncHandler(async (req, res) => {
  const from = parsePoint(req.query.from, 'from');
  const to = parsePoint(req.query.to, 'to');
  res.json(await route(from, to));
}));

export default router;
