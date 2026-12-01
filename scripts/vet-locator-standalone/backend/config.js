/**
 * Settings for the standalone Vet Locator, read once at startup from the .env file in the
 * package folder (created from .env.example by SETUP.bat). Every setting has a safe default,
 * so the app also starts without a .env file.
 *
 * The names match the full Smart Pet Care System server, so the shared service files
 * (services/geo.js, services/mapCache.js) work unchanged.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV_FILE = path.join(PACKAGE_ROOT, '.env');

// Node 20.12+ reads .env files natively (no extra package needed)
if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

const str = (name, fallback = '') => (process.env[name] ?? fallback).trim();
const num = (name, fallback) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
const noTrailingSlash = (url) => url.replace(/\/+$/, '');

export const env = {
  PORT: num('PORT', 5173),

  // Google Maps browser key: empty = the app uses our own clinic map only (see .env.example)
  GOOGLE_KEY: str('GOOGLE_MAPS_API_KEY') || str('GOOGLE_PLACES_API_KEY'),
  GOOGLE_MAPS_MAP_ID: str('GOOGLE_MAPS_MAP_ID', 'DEMO_MAP_ID') || 'DEMO_MAP_ID',

  // "Our Map" helpers: OpenStreetMap area search (Nominatim) and driving routes (OSRM)
  NOMINATIM_URL: noTrailingSlash(str('NOMINATIM_URL', 'https://nominatim.openstreetmap.org')),
  OSRM_URL: noTrailingSlash(str('OSRM_URL', 'https://router.project-osrm.org')),
  GEO_TIMEOUT_MS: num('GEO_TIMEOUT_MS', 8000),

  // Map tiles/fonts: downloaded once from OpenFreeMap, then served from this disk cache
  MAP_CACHE_DIR: str('MAP_CACHE_DIR', 'map-cache') || 'map-cache',
  MAP_SOURCE_URL: noTrailingSlash(str('MAP_SOURCE_URL', 'https://tiles.openfreemap.org')),
};
