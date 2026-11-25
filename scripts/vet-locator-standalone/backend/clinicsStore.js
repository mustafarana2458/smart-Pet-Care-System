/**
 * Clinic data for the standalone Vet Locator: our 85 stored clinics, loaded from
 * data/clinics.json into memory (no database needed).
 *
 * The functions here answer the same questions, with the same JSON shape, as the MongoDB
 * version in the full project (backend/src/controllers/clinics.controller.js), so the
 * frontend code is identical in both.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from './utils/httpError.js';
import { MAJOR_CITIES } from './utils/cities.js';

const DATA_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'clinics.json');
export const CLINIC_SERVICES = ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding', 'laboratory', 'xray_ultrasound'];

/** All clinics, read once at startup. Each has: id, name, area, address, city, lat, lng, ... */
export const clinics = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

/** Great-circle distance in metres. */
function distanceMeters(a, b) {
  const R = 6371008.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Both lat and lng, or neither. */
function parsePosition({ lat, lng }) {
  if (lat === undefined && lng === undefined) return null;
  const la = Number(lat);
  const lo = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) {
    throw new HttpError(400, 'Invalid location: lat must be -90..90 and lng -180..180.');
  }
  return { lat: la, lng: lo };
}

/** Optional search radius (km), only together with a position. */
function parseRadius(value, position) {
  if (value === undefined || value === '') return null;
  const km = Number(value);
  if (!position) throw new HttpError(400, 'radiusKm needs lat and lng.');
  if (!Number.isFinite(km) || km < 0.5 || km > 100) throw new HttpError(400, 'radiusKm must be between 0.5 and 100.');
  return km;
}

/**
 * GET /api/clinics?q=&city=&area=&service=a,b&open24h=true&lat=&lng=&radiusKm=
 *   q: part of the name, area, address or city; service: the clinic must offer ALL of them;
 *   lat/lng: nearest first with distanceKm; radiusKm: only clinics within that distance.
 */
export function listClinics(query) {
  const term = typeof query.q === 'string' ? query.q.trim().slice(0, 60).toLowerCase() : '';
  const city = typeof query.city === 'string' ? query.city.trim() : '';
  const area = typeof query.area === 'string' ? query.area.trim() : '';
  const services = query.service ? String(query.service).split(',').map((s) => s.trim()).filter(Boolean) : [];
  const unknown = services.filter((s) => !CLINIC_SERVICES.includes(s));
  if (unknown.length) throw new HttpError(400, `Unknown service: ${unknown.join(', ')}`);
  const position = parsePosition(query);
  const radiusKm = parseRadius(query.radiusKm, position);

  let rows = clinics.filter((c) => (!term || [c.name, c.area, c.address, c.city].some((s) => s.toLowerCase().includes(term)))
    && (!city || c.city === city)
    && (!area || c.area === area)
    && services.every((s) => c.services.includes(s))
    && (query.open24h !== 'true' || c.open24h));

  if (position) {
    rows = rows
      .map((c) => ({ ...c, meters: distanceMeters(position, c) }))
      .filter((c) => !radiusKm || c.meters <= radiusKm * 1000)
      .sort((a, b) => a.meters - b.meters)
      .map(({ meters, ...c }) => ({ ...c, distanceKm: Math.round(meters / 100) / 10 }));
    return { clinics: rows, sortedBy: 'distance' };
  }

  // Major cities first (in MAJOR_CITIES order), then other towns A–Z; inside a city by area, name
  const rank = (name) => (MAJOR_CITIES.includes(name) ? MAJOR_CITIES.indexOf(name) : MAJOR_CITIES.length);
  rows = [...rows].sort((a, b) => rank(a.city) - rank(b.city)
    || a.city.localeCompare(b.city) || a.area.localeCompare(b.area) || a.name.localeCompare(b.name));
  return { clinics: rows.map((c) => ({ ...c, distanceKm: null })), sortedBy: 'city' };
}

/** GET /api/clinics/areas?city=  -> areas (of one city, or all), A–Z */
export function listAreas(query) {
  const city = typeof query.city === 'string' ? query.city.trim() : '';
  const areas = [...new Set(clinics.filter((c) => !city || c.city === city).map((c) => c.area))];
  return { areas: areas.sort((a, b) => a.localeCompare(b)) };
}

/** GET /api/clinics/cities -> [{ city, count, major, lat, lng }] (lat/lng = average of its clinics) */
export function listCities() {
  const groups = new Map();
  for (const c of clinics) {
    const g = groups.get(c.city) || { city: c.city, count: 0, lat: 0, lng: 0 };
    g.count += 1; g.lat += c.lat; g.lng += c.lng;
    groups.set(c.city, g);
  }
  const cities = [...groups.values()]
    .map((g) => ({
      city: g.city,
      count: g.count,
      major: MAJOR_CITIES.includes(g.city),
      lat: Math.round((g.lat / g.count) * 1e4) / 1e4,
      lng: Math.round((g.lng / g.count) * 1e4) / 1e4,
    }))
    .sort((a, b) => Number(b.major) - Number(a.major) || b.count - a.count || a.city.localeCompare(b.city));
  return { cities, total: clinics.length };
}
