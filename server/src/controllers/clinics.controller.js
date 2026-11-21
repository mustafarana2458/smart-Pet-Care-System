/**
 * Vet Locator, all of Pakistan (read-only).
 *   GET /api/clinics?q=&city=&area=&service=emergency,surgery&open24h=true&lat=31.5&lng=74.3
 *     - q: partial match on name, area, address or city
 *     - city / area: exact match
 *     - service: comma-separated; a clinic must offer ALL of them
 *     - lat/lng: sort by distance and include distanceKm
 *     - radiusKm (with lat/lng, 0.5..100): only clinics within that distance (area search uses 5)
 *   GET /api/clinics/areas?city=     areas (optionally of one city)
 *   GET /api/clinics/cities          [{ city, count, major, lat, lng }] (lat/lng = average of its clinics)
 */
import { VetClinic, CLINIC_SERVICES } from '../models/VetClinic.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';
import { MAJOR_CITIES } from '../utils/cities.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter(query) {
  const filter = {};

  const term = typeof query.q === 'string' ? query.q.trim().slice(0, 60) : '';
  if (term) {
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = [{ name: rx }, { area: rx }, { address: rx }, { city: rx }];
  }

  if (typeof query.city === 'string' && query.city.trim()) {
    filter.city = query.city.trim();
  }

  if (typeof query.area === 'string' && query.area.trim()) {
    filter.area = query.area.trim();
  }

  if (query.service) {
    const services = String(query.service).split(',').map((s) => s.trim()).filter(Boolean);
    const unknown = services.filter((s) => !CLINIC_SERVICES.includes(s));
    if (unknown.length) throw new HttpError(400, `Unknown service: ${unknown.join(', ')}`);
    if (services.length) filter.services = { $all: services };
  }

  if (query.open24h === 'true') filter.open24h = true;
  return filter;
}

/** Parse lat/lng; both or neither must be given. */
function parsePosition({ lat, lng }) {
  if (lat === undefined && lng === undefined) return null;
  const la = Number(lat);
  const lo = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
    throw new HttpError(400, 'Invalid location: lat must be -90..90 and lng -180..180.');
  }
  return { lat: la, lng: lo };
}

/** Optional search radius; only meaningful together with a position. */
function parseRadius(value, position) {
  if (value === undefined || value === '') return null;
  const km = Number(value);
  if (!position) throw new HttpError(400, 'radiusKm needs lat and lng.');
  if (!Number.isFinite(km) || km < 0.5 || km > 100) throw new HttpError(400, 'radiusKm must be between 0.5 and 100.');
  return km;
}

export const listClinics = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query);
  const position = parsePosition(req.query);
  const radiusKm = parseRadius(req.query.radiusKm, position);

  if (position) {
    // Nearest first, using the 2dsphere index
    const rows = await VetClinic.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [position.lng, position.lat] },
          distanceField: 'distanceMeters',
          spherical: true,
          query: filter,
          ...(radiusKm ? { maxDistance: radiusKm * 1000 } : {}),
        },
      },
    ]);
    const clinics = rows.map((row) => VetClinic.hydrate(row).toPublicJSON(row.distanceMeters));
    return res.json({ clinics, sortedBy: 'distance' });
  }

  // Major cities first (in MAJOR_CITIES order), then other towns A–Z; inside a city by area, name
  const rank = (city) => (MAJOR_CITIES.includes(city) ? MAJOR_CITIES.indexOf(city) : MAJOR_CITIES.length);
  const clinics = (await VetClinic.find(filter)).sort((a, b) => rank(a.city) - rank(b.city)
    || a.city.localeCompare(b.city) || a.area.localeCompare(b.area) || a.name.localeCompare(b.name));
  res.json({ clinics: clinics.map((c) => c.toPublicJSON()), sortedBy: 'city' });
});

export const listAreas = asyncHandler(async (req, res) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const areas = await VetClinic.distinct('area', city ? { city } : {});
  res.json({ areas: areas.sort((a, b) => a.localeCompare(b)) });
});

export const listCities = asyncHandler(async (_req, res) => {
  const rows = await VetClinic.aggregate([
    {
      $group: {
        _id: '$city',
        count: { $sum: 1 },
        lng: { $avg: { $arrayElemAt: ['$location.coordinates', 0] } },
        lat: { $avg: { $arrayElemAt: ['$location.coordinates', 1] } },
      },
    },
  ]);
  const cities = rows
    .map((r) => ({
      city: r._id,
      count: r.count,
      major: MAJOR_CITIES.includes(r._id),
      lat: Math.round(r.lat * 1e4) / 1e4,
      lng: Math.round(r.lng * 1e4) / 1e4,
    }))
    .sort((a, b) => Number(b.major) - Number(a.major) || b.count - a.count || a.city.localeCompare(b.city));
  res.json({ cities, total: rows.reduce((n, r) => n + r.count, 0) });
});
