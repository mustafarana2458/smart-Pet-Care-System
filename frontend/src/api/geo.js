/**
 * Vet Locator map helpers on our server (see backend/src/routes/geo.routes.js).
 */
import { http } from './http'

export const geoApi = {
  /** → { enabled: false } or { enabled: true, apiKey, mapId } (Google Map mode) */
  googleConfig: () => http.get('/geo/google-config'),
  /** Area name → { result: { name, lat, lng } | null } (OpenStreetMap, used on our own map) */
  geocode: (q) => http.get(`/geo/geocode?q=${encodeURIComponent(q)}`),
  /** → { distanceMeters, durationSeconds, coordinates: [[lng, lat], ...] } (OSRM, used on our own map) */
  route: (from, to) => http.get(`/geo/route?from=${from.lat},${from.lng}&to=${to.lat},${to.lng}`),
}
