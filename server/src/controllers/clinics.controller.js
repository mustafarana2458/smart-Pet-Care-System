/**
 * Vet Locator (read-only).
 *   GET /api/clinics?q=&area=&service=emergency,surgery&open24h=true&lat=31.5&lng=74.3
 *     - q: partial match on name, area or address
 *     - service: comma-separated; a clinic must offer ALL of them
 *     - lat/lng: sort by distance and include distanceKm
 *   GET /api/clinics/areas
 */
import { VetClinic, CLINIC_SERVICES } from '../models/VetClinic.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter(query) {
  const filter = {};

  const term = typeof query.q === 'string' ? query.q.trim().slice(0, 60) : '';
  if (term) {
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = [{ name: rx }, { area: rx }, { address: rx }];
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

export const listClinics = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query);
  const position = parsePosition(req.query);

  if (position) {
    // Nearest first, using the 2dsphere index
    const rows = await VetClinic.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [position.lng, position.lat] },
          distanceField: 'distanceMeters',
          spherical: true,
          query: filter,
        },
      },
    ]);
    const clinics = rows.map((row) => VetClinic.hydrate(row).toPublicJSON(row.distanceMeters));
    return res.json({ clinics, sortedBy: 'distance' });
  }

  const clinics = await VetClinic.find(filter).sort({ area: 1, name: 1 });
  res.json({ clinics: clinics.map((c) => c.toPublicJSON()), sortedBy: 'area' });
});

export const listAreas = asyncHandler(async (_req, res) => {
  const areas = await VetClinic.distinct('area');
  res.json({ areas: areas.sort((a, b) => a.localeCompare(b)) });
});
