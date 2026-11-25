/**
 * Fills the Vet Locator map cache (backend/map-cache) before a demo, so the map is fast and
 * works even without internet afterwards. Safe to run again: cached tiles are skipped.
 *
 *   npm run map:warm              Pakistan overview (zoom 0–7) + around every clinic (zoom 8–14)
 *   npm run map:warm -- --quick   overview + clinics up to zoom 12 only (fewer downloads)
 *   npm run map:warm -- --count   only print how many tiles would be checked
 *
 * Downloads go to OpenFreeMap 4 at a time; on a slow connection the full run can take a while.
 */
import { tileRange, getTile, isAllowedTile, REGION, FONTSTACKS, getFont, CACHE_ROOT } from '../src/services/mapCache.js';
import { allVetClinics } from '../src/seed/seedVetClinics.js';

const quick = process.argv.includes('--quick');
const PAKISTAN = { west: 60.8, south: 23.6, east: 77.9, north: 37.1 };
/** Radius (km) around each clinic per zoom: wide at low zoom, just the neighbourhood at 14. */
const RADIUS_KM = { 8: 25, 9: 20, 10: 15, 11: 10, 12: 6, 13: 3, 14: 1.5 };
const maxZoom = quick ? 12 : 14;

const tiles = new Set();
const add = (box, z) => {
  const r = tileRange(box, z);
  for (let x = r.x0; x <= r.x1; x += 1) for (let y = r.y0; y <= r.y1; y += 1) {
    if (isAllowedTile(z, x, y)) tiles.add(`${z}/${x}/${y}`);
  }
};
for (let z = 0; z <= 7; z += 1) add(z < 6 ? PAKISTAN : REGION, z);
for (const c of allVetClinics) {
  const [lng, lat] = c.location.coordinates;
  for (let z = 8; z <= maxZoom; z += 1) {
    const dLat = RADIUS_KM[z] / 111;
    const dLng = RADIUS_KM[z] / (111 * Math.cos((lat * Math.PI) / 180));
    add({ west: lng - dLng, east: lng + dLng, south: lat - dLat, north: lat + dLat }, z);
  }
}

const list = [...tiles];
console.log(`[map] ${list.length} tiles for ${allVetClinics.length} clinics (cache: ${CACHE_ROOT})`);
if (process.argv.includes('--count')) process.exit(0);
let done = 0, downloaded = 0, failed = 0, bytes = 0;
const started = Date.now();
async function worker() {
  while (list.length) {
    const [z, x, y] = list.shift().split('/').map(Number);
    try {
      const r = await getTile(z, x, y);
      if (!r.cached) { downloaded += 1; bytes += r.data.length; }
    } catch { failed += 1; }
    done += 1;
    if (done % 50 === 0 || list.length === 0) {
      const mins = ((Date.now() - started) / 60000).toFixed(1);
      process.stdout.write(`\r[map] ${done}/${tiles.size} tiles, ${downloaded} downloaded (${(bytes / 1e6).toFixed(1)} MB), ${failed} failed, ${mins} min   `);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
for (const f of FONTSTACKS) for (const r of ['0-255', '256-511', '512-767', '7680-7935', '8192-8447']) await getFont(f, r).catch(() => {});
console.log(failed ? `\n[map] Done with ${failed} failures: run it again to retry them.` : '\n[map] Done. The map now loads from this computer.');
