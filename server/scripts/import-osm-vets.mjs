/**
 * ONE-TIME import of OpenStreetMap veterinary clinics in Pakistan (run by hand, not by the app).
 * Writes src/seed/data/vetClinicsOsm.js, which is committed; `npm run seed` then loads it.
 *
 *   node scripts/import-osm-vets.mjs                 # download from Overpass, write the seed file
 *   node scripts/import-osm-vets.mjs --raw <dir>     # reuse vets.json / places.json saved earlier
 *   node scripts/import-osm-vets.mjs --save <dir>    # also save the raw Overpass answers
 *
 * Rules (also written into the generated file):
 *  - Source: amenity=veterinary or healthcare=veterinary inside Pakistan.
 *  - Skipped automatically: no name; no English/Latin name; already in a hand-made list
 *    (vetClinics.js / vetClinicsPakistan.js: same OSM element, or a name starting with the
 *    same two words within 150 m).
 *  - Skipped by hand (EXCLUDE below, each with its reason): shops, traders, pharmacies, offices,
 *    labs, hospitals for people, entries that are only a person's name.
 *  - Nothing is guessed: phones / timings come only from OSM tags; services are left empty.
 *  - City: OpenStreetMap Nominatim reverse lookup of the clinic's point (city, then tehsil town,
 *    then district), in English; addr:city only if that lookup has nothing.
 *  - Area: addr:suburb / addr:neighbourhood, otherwise the nearest OSM suburb/neighbourhood
 *    within 3 km, otherwise the city.
 *  - Government (livestock department) hospitals get the agreed note.
 *  - Everything is unverified.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vetClinics } from '../src/seed/data/vetClinics.js';
import { vetClinicsPakistan } from '../src/seed/data/vetClinicsPakistan.js';

// Clinics researched by hand: OSM entries for the same place are skipped
const lahoreClinics = [...vetClinics, ...vetClinicsPakistan];

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'src', 'seed', 'data', 'vetClinicsOsm.js');

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const PK = 'area["ISO3166-1"="PK"][admin_level=2]->.pk;';
// Three small queries instead of one big one: public Overpass servers are often busy.
const VETS_QUERY = `[out:json][timeout:180];${PK}
(nwr["amenity"="veterinary"](area.pk);nwr["healthcare"="veterinary"](area.pk););
out center tags;`;
const PLACES_QUERY = `[out:json][timeout:180];${PK}
node["place"~"^(city|town)$"](area.pk);
out body;`; // body = tags + coordinates
const localitiesQuery = (points) => `[out:json][timeout:180];
(${points.map((p) => `node(around:3000,${p.lat},${p.lng})["place"~"^(suburb|neighbourhood|quarter)$"];`).join('')});
out body;`; // body = tags + coordinates

export const GOVT_NOTE =
  'Government veterinary hospital (livestock department): call to check whether they see pets.';

/** Elements left out by hand after reviewing every name (2026-11-19). Key = "type/id". */
const EXCLUDE = {
  'node/4748732723': 'poultry chick business, not a clinic',
  'node/4748805425': 'poultry chick business, not a clinic',
  'node/5269655708': 'trading company, not a clinic',
  'node/14256903301': 'pharmacy, not a clinic',
  'node/12231638766': 'medical store, not a clinic',
  'node/11020135521': 'veterinary store, not a clinic',
  'node/4825355443': 'government office, not a clinic',
  'node/12758348058': 'poultry diagnostic laboratory, not a clinic',
  'way/1009490639': 'hospital for people (also excluded from the Lahore list)',
  'node/6216650086': "only a person's name, no clinic name",
  'node/5639168422': "only a person's name (also excluded from the Lahore list)",
  'node/5967861985': "only a person's name (also excluded from the Lahore list)",
  'node/4116610097': "only a person's name, no clinic name",
};

/** OSM names that also contain the address; the address part is already in addr:* tags. */
const NAME_FIX = {
  'node/12204779079': 'Healthy Pets Clinic',
};

// ── helpers ──
const args = process.argv.slice(2);
const argValue = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function overpass(query, label) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const url = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'SmartPetCare-FYP-import/1.0' },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(240000),
      });
      const text = await res.text();
      if (res.ok && text.trim().startsWith('{')) return JSON.parse(text);
      console.warn(`[osm] ${label}: ${url} answered ${res.status}, retrying…`);
    } catch (err) {
      console.warn(`[osm] ${label}: ${url} failed (${err.message}), retrying…`);
    }
    await sleep(10000 * (attempt + 1));
  }
  throw new Error(`Overpass did not answer the ${label} query. Try again later.`);
}

const toRad = (d) => (d * Math.PI) / 180;
function km(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
}

const hasLatin = (s) => /[A-Za-z]/.test(s || '');
const englishName = (tags) => [tags['name:en'], tags.name, tags['name:latin']].find((n) => n && hasLatin(n))?.trim() || null;
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** First two words of a name, lower case, "&" read as "and" (for duplicate checks). */
const firstWords = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);

function nearest(point, places, maxKm) {
  let best = null;
  let bestKm = maxKm;
  for (const p of places) {
    const d = km(point, p);
    if (d <= bestKm) { best = p; bestKm = d; }
  }
  return best;
}

function phonesOf(tags) {
  const raw = [tags.phone, tags['contact:phone'], tags.mobile, tags['contact:mobile']].filter(Boolean).join(';');
  return [...new Set(raw.split(/[;,/]/).map(clean).filter((p) => /\d{6,}/.test(p.replace(/\D/g, ''))))];
}

const isGovernment = (name, tags) =>
  /\b(civil|govt\.?|government|sarkari)\b/i.test(name) || tags['operator:type'] === 'government' || /livestock/i.test(tags.operator || '');

// ── main ──
const rawDir = argValue('--raw');
const saveDir = argValue('--save');
const readRaw = (name) => {
  const file = rawDir && path.join(rawDir, name);
  return file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
};
const saveRaw = (name, data) => {
  if (!saveDir) return;
  fs.mkdirSync(saveDir, { recursive: true });
  fs.writeFileSync(path.join(saveDir, name), JSON.stringify(data));
};

let vetsJson = readRaw('vets.json');
if (!vetsJson) {
  console.log('[osm] Downloading veterinary clinics…');
  vetsJson = await overpass(VETS_QUERY, 'vets');
  saveRaw('vets.json', vetsJson);
}
let placesJson = readRaw('places.json');
if (!placesJson) {
  console.log('[osm] Downloading city and town points…');
  placesJson = await overpass(PLACES_QUERY, 'places');
  saveRaw('places.json', placesJson);
}
let localitiesJson = readRaw('localities.json');
if (!localitiesJson) {
  console.log('[osm] Downloading neighbourhood names near each clinic…');
  const pts = vetsJson.elements.map((e) => ({ lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon })).filter((p) => p.lat);
  try {
    localitiesJson = await overpass(localitiesQuery(pts), 'localities');
    saveRaw('localities.json', localitiesJson);
  } catch (err) {
    console.warn(`[osm] ${err.message} Areas will fall back to the city name.`);
    localitiesJson = { elements: [] };
  }
}

// ── City from Nominatim reverse lookup (cached in the raw folder) ──
const reverseCache = readRaw('reverse.json') || {};
async function reverseCity(key, point) {
  if (!reverseCache[key]) {
    await sleep(1100); // Nominatim usage policy: max 1 request per second
    for (let attempt = 0; attempt < 4 && !reverseCache[key]; attempt += 1) {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=en&lat=${point.lat}&lon=${point.lng}`;
        const res = await fetch(url, { headers: { 'User-Agent': 'SmartPetCare-FYP-import/1.0' }, signal: AbortSignal.timeout(30000) });
        if (res.ok) reverseCache[key] = (await res.json()).address || {};
      } catch { await sleep(3000); }
    }
  }
  const a = reverseCache[key] || {};
  const strip = (s) => clean(s).replace(/\s+(City Tehsil|Tehsil|Taluka|Division|District)$/i, '');
  const pick = [a.city, a.town, a.municipality, a.county].find((x) => hasLatin(x));
  return pick ? strip(pick) : null;
}

const placePoint = (e) => ({ name: englishName(e.tags), place: e.tags.place, lat: e.lat, lng: e.lon });
const cities = placesJson.elements.filter((e) => e.tags?.place === 'city').map(placePoint).filter((p) => p.name);
const towns = placesJson.elements.filter((e) => e.tags?.place === 'town').map(placePoint).filter((p) => p.name);
const localities = localitiesJson.elements.filter((e) => e.tags?.place).map(placePoint).filter((p) => p.name);
const vets = vetsJson.elements.filter((e) => e.tags && (e.tags.amenity === 'veterinary' || e.tags.healthcare === 'veterinary'));

const lahoreOsmIds = new Set(lahoreClinics.filter((c) => c.osmData).map((c) => c.source.url.split('openstreetmap.org/')[1]));
const skipped = [];
const clinics = [];
const usedSlugs = new Set(lahoreClinics.map((c) => c.slug));

for (const e of vets) {
  const key = `${e.type}/${e.id}`;
  const lat = e.lat ?? e.center?.lat;
  const lng = e.lon ?? e.center?.lon;
  const point = { lat, lng };
  const name = NAME_FIX[`${e.type}/${e.id}`] || englishName(e.tags);
  const label = clean(e.tags.name || e.tags['name:en'] || '(no name)');

  if (!e.tags.name && !e.tags['name:en']) { skipped.push({ key, name: label, reason: 'no name' }); continue; }
  if (!name) { skipped.push({ key, name: label, reason: 'no English/Latin name' }); continue; }
  if (EXCLUDE[key]) { skipped.push({ key, name: label, reason: EXCLUDE[key] }); continue; }
  if (lahoreOsmIds.has(key)) { skipped.push({ key, name: label, reason: 'already in the hand-made Lahore list' }); continue; }
  const twin = lahoreClinics.find((c) => firstWords(c.name) === firstWords(name)
    && km(point, { lat: c.location.coordinates[1], lng: c.location.coordinates[0] }) < 0.15);
  if (twin) { skipped.push({ key, name: label, reason: `same as "${twin.name}" (${twin.city}) in a hand-made list` }); continue; }

  const tagCity = clean(e.tags['addr:city']);
  const city = (await reverseCity(key, point)) || (hasLatin(tagCity) ? tagCity : null)
    || (nearest(point, cities, 30) || nearest(point, towns, 20))?.name;
  if (!city) { skipped.push({ key, name: label, reason: 'could not work out its city' }); continue; }

  const tagArea = clean(e.tags['addr:suburb'] || e.tags['addr:neighbourhood'] || e.tags['addr:quarter']);
  const area = (hasLatin(tagArea) && tagArea) || nearest(point, localities, 3)?.name || city;

  const street = clean([e.tags['addr:housenumber'], e.tags['addr:street']].filter(Boolean).join(' '));
  const full = clean(e.tags['addr:full']);
  let address;
  if (hasLatin(full)) address = full.toLowerCase().includes(city.toLowerCase()) ? full : `${full}, ${city}`;
  else if (hasLatin(street)) address = [street, area !== city ? area : null, city].filter(Boolean).join(', ');
  else address = `${area !== city ? `${area}, ` : ''}${city} (street address not listed on OpenStreetMap)`;

  const hours = clean(e.tags.opening_hours);
  const notes = [];
  if (isGovernment(name, e.tags)) notes.push(GOVT_NOTE);
  if (e.tags.website || e.tags['contact:website']) notes.push(`Website: ${e.tags.website || e.tags['contact:website']}`);

  let slug = slugify(`${name}-${area === city ? city : `${area}-${city}`}`);
  if (usedSlugs.has(slug)) slug = `${slug}-${e.id}`;
  usedSlugs.add(slug);

  clinics.push({
    slug,
    name,
    area,
    address,
    city,
    phones: phonesOf(e.tags),
    timings: hours ? `${hours} (as listed on OpenStreetMap)` : '',
    open24h: hours === '24/7',
    services: [],
    location: { type: 'Point', coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))] },
    locationPrecision: 'exact',
    verified: false,
    lastChecked: null,
    osm: key,
    notes: notes.join(' '),
  });
}

saveRaw('reverse.json', reverseCache);
clinics.sort((a, b) => a.city.localeCompare(b.city) || a.area.localeCompare(b.area) || a.name.localeCompare(b.name));

// ── report ──
const perCity = {};
clinics.forEach((c) => { perCity[c.city] = (perCity[c.city] || 0) + 1; });
console.log(`[osm] ${vets.length} OSM elements -> ${clinics.length} clinics, ${skipped.length} skipped`);
console.log('[osm] Per city:', Object.entries(perCity).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(', '));
if (args.includes('--list')) {
  clinics.forEach((c) => console.log(`  + ${c.osm} | ${c.name} | ${c.area} | ${c.city}${c.notes ? ' | GOVT/notes' : ''}`));
  skipped.forEach((s) => console.log(`  - ${s.key} | ${s.name} | ${s.reason}`));
}
if (args.includes('--dry')) process.exit(0);

// ── write the seed file ──
const stamp = vetsJson.osm3s?.timestamp_osm_base || new Date().toISOString();
const lines = [];
lines.push('/**');
lines.push(' * Veterinary clinics in Pakistan from OpenStreetMap. GENERATED FILE: do not edit by hand.');
lines.push(' * Re-create with `node scripts/import-osm-vets.mjs` (see that script for the rules).');
lines.push(` * OpenStreetMap data as of ${stamp}. © OpenStreetMap contributors, ODbL 1.0.`);
lines.push(' * Each clinic links to its OpenStreetMap entry. All entries are unverified.');
lines.push(' *');
lines.push(` * ${clinics.length} clinics kept, ${skipped.length} OpenStreetMap entries skipped:`);
skipped.forEach((s) => lines.push(` *  - ${s.key} "${s.name.replace(/\*\//g, '')}": ${s.reason}`));
lines.push(' */');
lines.push('');
lines.push(`export const OSM_EXTRACT_DATE = '${stamp.slice(0, 10)}';`);
lines.push('');
lines.push('const osm = (ref) => ({ label: \'OpenStreetMap\', url: `https://www.openstreetmap.org/${ref}` });');
lines.push('');
lines.push('export const vetClinicsOsm = [');
for (const c of clinics) {
  const { osm, ...rest } = c;
  const body = JSON.stringify(rest, null, 2).split('\n').slice(1, -1).map((l) => `  ${l}`).join('\n');
  lines.push(`  {\n${body},\n    source: osm('${osm}'),\n    osmData: true,\n  },`);
}
lines.push('];');
lines.push('');
fs.writeFileSync(OUT, lines.join('\n'));
console.log(`[osm] Wrote ${path.relative(process.cwd(), OUT)}`);
