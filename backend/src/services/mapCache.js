/**
 * Map tile + font cache for the Vet Locator (OpenFreeMap vector tiles, OpenMapTiles schema).
 *
 * Why: from Pakistani connections OpenFreeMap is reachable but slow (a country-level tile is
 * ~300 KB; measured 20–90 KB/s with multi-second TLS handshakes). This server downloads each
 * tile/font ONCE, keeps it on disk, and serves it locally afterwards, so the map is fast for
 * every device (laptop and phones on the same Wi-Fi) and keeps working offline once cached.
 * `npm run map:warm` fills the cache before a demo.
 *
 * Disk layout (MAP_CACHE_DIR, default backend/map-cache, not committed):
 *   tiles/<version>/<z>/<x>/<y>.pbf   version = OpenFreeMap's weekly build, from its TileJSON
 *   fonts/<fontstack>/<range>.pbf
 *   meta.json                         last known tile version (used when offline)
 * Fonts for Latin labels also ship with the app in backend/assets/map-fonts (checked first).
 *
 * Abuse guard: only zoom 0–14, and from zoom 6 only tiles over Pakistan and its neighbours,
 * so this cannot be used as a general-purpose tile proxy. Other tiles get "204 No Content",
 * which MapLibre treats as an empty tile.
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CACHE_ROOT = path.resolve(SERVER_ROOT, env.MAP_CACHE_DIR);
const BUNDLED_FONTS = path.join(SERVER_ROOT, 'assets', 'map-fonts');
const META_FILE = path.join(CACHE_ROOT, 'meta.json');

export const MAX_ZOOM = 14;
export const FONTSTACKS = ['Noto Sans Regular', 'Noto Sans Bold'];
/** Pakistan with a margin (lon/lat). Tiles from zoom 6 up must touch this box. */
export const REGION = { west: 58, south: 21, east: 81, north: 39 };
const REGION_MIN_ZOOM = 6;

const UPSTREAM_TIMEOUT_MS = 60000;
const VERSION_TTL_MS = 6 * 60 * 60 * 1000;
const USER_AGENT = 'SmartPetCare-FYP/1.0 (vet locator tile cache)';

// ── tile coordinates ──
const lon2x = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const lat2y = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

/** Tile range {x0..x1, y0..y1} covering a lon/lat box at zoom z. */
export function tileRange(box, z) {
  const max = 2 ** z - 1;
  const clamp = (v) => Math.min(max, Math.max(0, v));
  return {
    x0: clamp(lon2x(box.west, z)), x1: clamp(lon2x(box.east, z)),
    y0: clamp(lat2y(box.north, z)), y1: clamp(lat2y(box.south, z)),
  };
}

/** Is this tile allowed through the cache? (valid coordinates; region check from zoom 6) */
export function isAllowedTile(z, x, y) {
  if (![z, x, y].every(Number.isInteger) || z < 0 || z > MAX_ZOOM) return false;
  if (x < 0 || y < 0 || x >= 2 ** z || y >= 2 ** z) return false;
  if (z < REGION_MIN_ZOOM) return true;
  const r = tileRange(REGION, z);
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
}

// ── upstream ──
async function fetchUpstream(url) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
  if (!res.ok) {
    const err = new Error(`Map server answered ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return Buffer.from(await res.arrayBuffer()); // fetch already removed any gzip encoding
}

async function writeAtomic(file, data) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fsp.writeFile(tmp, data);
  await fsp.rename(tmp, file);
}

const readIfExists = (file) => fsp.readFile(file).catch(() => null);

/** Same in-flight request shared by everyone asking for the same key. */
const inFlight = new Map();
function once(key, fn) {
  if (!inFlight.has(key)) inFlight.set(key, fn().finally(() => inFlight.delete(key)));
  return inFlight.get(key);
}

// ── tile version (OpenFreeMap rebuilds weekly; the TileJSON names the current build) ──
let versionCache = { value: null, at: 0 };

export async function tileVersion() {
  if (versionCache.value && Date.now() - versionCache.at < VERSION_TTL_MS) return versionCache.value;
  return once('version', async () => {
    try {
      const json = JSON.parse((await fetchUpstream(`${env.MAP_SOURCE_URL}/planet`)).toString('utf8'));
      // e.g. https://tiles.openfreemap.org/planet/20261115_080022_pt/{z}/{x}/{y}.pbf
      const match = /\/planet\/([^/]+)\/\{z\}/.exec(json.tiles?.[0] || '');
      if (!match) throw new Error('Unexpected TileJSON from the map server');
      versionCache = { value: match[1], at: Date.now() };
      await writeAtomic(META_FILE, JSON.stringify({ version: match[1], checkedAt: new Date().toISOString() }));
      return match[1];
    } catch (err) {
      // Offline or map server down: keep using the last version we know about
      const known = versionCache.value || JSON.parse((await readIfExists(META_FILE))?.toString('utf8') || '{}').version;
      if (known) { versionCache = { value: known, at: Date.now() - VERSION_TTL_MS + 5 * 60 * 1000 }; return known; }
      throw err;
    }
  });
}

/** Any cached copy of this tile from an older build (used when the map server can't be reached). */
async function olderCachedTile(z, x, y) {
  const dirs = await fsp.readdir(path.join(CACHE_ROOT, 'tiles')).catch(() => []);
  for (const v of dirs.sort().reverse()) {
    const data = await readIfExists(path.join(CACHE_ROOT, 'tiles', v, String(z), String(x), `${y}.pbf`));
    if (data) return data;
  }
  return null;
}

/**
 * Returns { data, cached } for a tile, downloading it once if needed.
 * Throws if the tile is not on disk and the map server cannot be reached.
 */
export async function getTile(z, x, y) {
  let version = null;
  try { version = await tileVersion(); } catch { /* offline with no meta yet */ }
  if (version) {
    const file = path.join(CACHE_ROOT, 'tiles', version, String(z), String(x), `${y}.pbf`);
    const hit = await readIfExists(file);
    if (hit) return { data: hit, cached: true };
    try {
      const data = await once(`t/${version}/${z}/${x}/${y}`, async () => {
        const body = await fetchUpstream(`${env.MAP_SOURCE_URL}/planet/${version}/${z}/${x}/${y}.pbf`);
        await writeAtomic(file, body);
        return body;
      });
      return { data, cached: false };
    } catch (err) {
      const old = await olderCachedTile(z, x, y);
      if (old) return { data: old, cached: true };
      throw err;
    }
  }
  const old = await olderCachedTile(z, x, y);
  if (old) return { data: old, cached: true };
  throw new Error('Map server unreachable and tile not cached');
}

/** Returns { data, cached } for a glyph range of an allowed font stack. */
export async function getFont(fontstack, range) {
  const bundled = await readIfExists(path.join(BUNDLED_FONTS, fontstack, `${range}.pbf`));
  if (bundled) return { data: bundled, cached: true };
  const file = path.join(CACHE_ROOT, 'fonts', fontstack, `${range}.pbf`);
  const hit = await readIfExists(file);
  if (hit) return { data: hit, cached: true };
  const data = await once(`f/${fontstack}/${range}`, async () => {
    const body = await fetchUpstream(`${env.MAP_SOURCE_URL}/fonts/${encodeURIComponent(fontstack)}/${range}.pbf`);
    await writeAtomic(file, body);
    return body;
  });
  return { data, cached: false };
}

export const cacheExists = () => fs.existsSync(CACHE_ROOT);
