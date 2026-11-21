/**
 * Free map helpers for the Vet Locator's "Our Map" mode (MapLibre + OpenStreetMap):
 *   - geocode(q):  area name -> position, via OpenStreetMap Nominatim (limited to Pakistan)
 *   - route(a, b): driving route between two points, via the public OSRM server
 *
 * Google mode does NOT use these: on the Google map the browser uses Google's own Places and
 * Routes services, because Google content may only be used with a Google map and vice versa
 * these OpenStreetMap results belong with our own map.
 *
 * Both services are shared community servers with fair-use rules, so this module:
 *   - sends an identifying User-Agent (required by Nominatim's usage policy),
 *   - sends at most one Nominatim request per second (queued),
 *   - keeps recent answers in memory (OpenStreetMap data, so caching is allowed),
 *   - gives up after GEO_TIMEOUT_MS (default 8 s) so the page never hangs.
 */
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const USER_AGENT = 'SmartPetCare/1.0 (university project; vet locator)';
const CACHE_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 500;

/** Tiny in-memory cache with expiry and a size cap (oldest entry dropped first). */
function makeCache() {
  const map = new Map();
  return {
    get(key) {
      const hit = map.get(key);
      if (!hit) return undefined;
      if (Date.now() - hit.at > CACHE_MS) { map.delete(key); return undefined; }
      return hit.value;
    },
    set(key, value) {
      if (map.size >= CACHE_MAX) map.delete(map.keys().next().value);
      map.set(key, { at: Date.now(), value });
    },
  };
}

const geocodeCache = makeCache();
const routeCache = makeCache();

/** fetch with a timeout; network problems become a 502/504 HttpError with a friendly message. */
async function fetchJson(url, what) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', 'Accept-Language': 'en' },
      signal: AbortSignal.timeout(env.GEO_TIMEOUT_MS),
    });
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    throw new HttpError(timedOut ? 504 : 502, `${what} is not reachable right now${timedOut ? ' (timed out)' : ''}. Please try again.`);
  }
  if (!res.ok) throw new HttpError(502, `${what} answered with an error (${res.status}). Please try again later.`);
  return res.json();
}

// Nominatim allows 1 request per second: chain calls so they never overlap or burst.
let nominatimQueue = Promise.resolve();
const NOMINATIM_GAP_MS = 1100;
function queueNominatim(task) {
  const run = nominatimQueue.then(task);
  nominatimQueue = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, NOMINATIM_GAP_MS)));
  return run;
}

/**
 * Area name -> { name, lat, lng } or null when nothing matches. Results are limited to Pakistan.
 */
export async function geocode(query) {
  const q = query.trim().replace(/\s+/g, ' ').slice(0, 120);
  const key = q.toLowerCase();
  const cached = geocodeCache.get(key);
  if (cached !== undefined) return cached;

  const url = `${env.NOMINATIM_URL}/search?${new URLSearchParams({ q, format: 'jsonv2', limit: '1', countrycodes: 'pk', 'accept-language': 'en' })}`;
  const rows = await queueNominatim(() => fetchJson(url, 'The area search service'));
  const top = Array.isArray(rows) ? rows[0] : null;
  const result = top
    ? { name: top.display_name, lat: Number(top.lat), lng: Number(top.lon) }
    : null;
  geocodeCache.set(key, result);
  return result;
}

/**
 * Driving route -> { distanceMeters, durationSeconds, coordinates: [[lng, lat], ...] }.
 * Points are rounded to ~10 m for the cache key (same trip = same answer).
 */
export async function route(from, to) {
  const r = (n) => n.toFixed(4);
  const key = `${r(from.lat)},${r(from.lng)};${r(to.lat)},${r(to.lng)}`;
  const cached = routeCache.get(key);
  if (cached) return cached;

  const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const data = await fetchJson(`${env.OSRM_URL}/route/v1/driving/${coords}?overview=full&geometries=geojson`, 'The route service');
  const best = data?.code === 'Ok' ? data.routes?.[0] : null;
  if (!best) throw new HttpError(404, 'No driving route was found between these points.');
  const result = {
    distanceMeters: Math.round(best.distance),
    durationSeconds: Math.round(best.duration),
    coordinates: best.geometry.coordinates,
  };
  routeCache.set(key, result);
  return result;
}
