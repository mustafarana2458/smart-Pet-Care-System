/**
 * Builds the standalone Vet Locator package:  npm run package:vets
 *
 * Output:
 *   vet-locator-standalone/            (project root, git-ignored; recreated on every run)
 *   <Desktop>/vet-locator-standalone.zip
 *
 * The package runs on its own with only Node.js: no login, no MongoDB, no AI service.
 * It is assembled from three sources, so it always matches the main app:
 *   1. scripts/vet-locator-standalone/  files that exist only in the package (server without
 *      database, app shell without login, SETUP.bat / START.bat, README, .env.example)
 *   2. shared code copied from frontend/ and backend/ (the Vet Locator page, maps, cards, theme,
 *      area search, routes, map tile cache), with a few import paths rewritten
 *   3. data/clinics.json exported from the clinic seed files (our 85 clinics)
 * The website is built here with the main client's Vite, so the recipient does not need to
 * build anything. The zip contains no node_modules and no map cache.
 *
 *   npm run package:vets          no .env: the recipient adds a Google key (or uses our map only)
 *   npm run package:vets:client   adds a ready .env with GOOGLE_MAPS_API_KEY from backend/.env,
 *                                 so the client does not need to edit anything
 * Either way the key exists only in that generated .env (git-ignored), never in git.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = path.join(ROOT, 'scripts', 'vet-locator-standalone');
const OUT = path.join(ROOT, 'vet-locator-standalone');
const MARKER = '.generated-by-package-vets';
const WITH_KEY = process.argv.includes('--with-key');
const CLIENT = path.join(ROOT, 'frontend');
const SERVER = path.join(ROOT, 'backend');

const step = (msg) => console.log(`\n▶ ${msg}`);
const fail = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };

// ── 0. Fresh output folder (only ever deletes a folder this script created) ──
step('Preparing vet-locator-standalone/');
if (fs.existsSync(OUT)) {
  if (!fs.existsSync(path.join(OUT, MARKER))) fail(`${OUT} exists but was not created by this script; move it away first.`);
  fs.rmSync(OUT, { recursive: true, force: true });
}
fs.mkdirSync(OUT, { recursive: true });
// Marker first, so the folder can be recreated even if this run stops half-way
fs.writeFileSync(path.join(OUT, MARKER), 'Created by "npm run package:vets" in the Smart Pet Care System project. Safe to delete.\n');

/** Copy one file, optionally rewriting its text. */
function copy(from, to, transform) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (!transform) { fs.copyFileSync(from, to); return; }
  const text = fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n'); // rewrites below assume LF
  const next = transform(text);
  if (next === text) fail(`Expected a change while copying ${path.relative(ROOT, from)}: the source changed, update package-vets.mjs.`);
  fs.writeFileSync(to, next);
}
const replaceExact = (pairs) => (text) => pairs.reduce((t, [a, b]) => {
  if (!t.includes(a)) fail(`Text not found while packaging: ${a.slice(0, 80)}`);
  return t.split(a).join(b);
}, text);

// ── 1. Package-only files ──
step('Copying package files (server, app shell, SETUP.bat, START.bat, README)');
(function copyTemplates(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const from = path.join(dir, entry.name);
    const to = path.join(OUT, path.relative(TEMPLATES, from));
    if (entry.isDirectory()) { copyTemplates(from); continue; }
    if (entry.name.endsWith('.bat')) {
      // Windows batch files need CRLF line endings
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, fs.readFileSync(from, 'utf8').replace(/\r?\n/g, '\r\n'));
    } else {
      copy(from, to);
    }
  }
})(TEMPLATES);

// ── 2a. Shared backend code ──
step('Copying shared backend code (area search, routes, map tiles)');
const B = (p) => path.join(OUT, 'backend', p);
copy(path.join(SERVER, 'src/utils/httpError.js'), B('utils/httpError.js'));
copy(path.join(SERVER, 'src/utils/cities.js'), B('utils/cities.js'));
copy(path.join(SERVER, 'src/services/geo.js'), B('services/geo.js'),
  replaceExact([["from '../config/env.js'", "from '../config.js'"]]));
copy(path.join(SERVER, 'src/services/mapCache.js'), B('services/mapCache.js'), replaceExact([
  ["from '../config/env.js'", "from '../config.js'"],
  // backend/services -> backend (the main server's file sits one folder deeper)
  ["path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')", "path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')"],
]));
copy(path.join(SERVER, 'src/routes/map.routes.js'), B('routes/map.routes.js'), replaceExact([
  ["import helmet from 'helmet';\n", ''],
  ["// The client may be on another origin in production; tiles are fetched with CORS.\nrouter.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }));\n",
    '// Website and tiles come from the same server here, so no cross-origin headers are needed.\n'],
]));
copy(path.join(SERVER, 'src/routes/geo.routes.js'), B('routes/geo.routes.js'), replaceExact([
  [' * Vet Locator map helpers (signed-in users only).', ' * Vet Locator map helpers (standalone package: no login, so open to the local browser).'],
  ["import { requireAuth } from '../middleware/requireAuth.js';\n", ''],
  ["from '../config/env.js'", "from '../config.js'"],
  ['router.use(requireAuth);\n', ''],
]));
copy(path.join(SERVER, 'scripts/warm-map-cache.mjs'), B('scripts/warm-map-cache.mjs'), replaceExact([
  ["from '../src/services/mapCache.js'", "from '../services/mapCache.js'"],
  ["import { allVetClinics } from '../src/seed/seedVetClinics.js';",
    "import { clinics } from '../clinicsStore.js';\n\n// Clinic positions in the same shape as the main project's seed data\nconst allVetClinics = clinics.map((c) => ({ location: { coordinates: [c.lng, c.lat] } }));"],
]));
fs.cpSync(path.join(SERVER, 'assets/map-fonts'), B('assets/map-fonts'), { recursive: true });

// ── 2b. Clinic data: seed files -> JSON (same fields the API returns) ──
step('Exporting our clinics to backend/data/clinics.json');
const seed = async (file, name) => (await import(pathToFileURL(path.join(SERVER, 'src/seed/data', file)).href))[name];
const all = [
  ...(await seed('vetClinics.js', 'vetClinics')),
  ...(await seed('vetClinicsPakistan.js', 'vetClinicsPakistan')),
  ...(await seed('vetClinicsOsm.js', 'vetClinicsOsm')),
];
const clinics = all.map((c) => ({
  id: c.slug,
  slug: c.slug,
  name: c.name,
  area: c.area,
  address: c.address,
  city: c.city,
  phones: c.phones || [],
  timings: c.timings || '',
  open24h: !!c.open24h,
  services: c.services || [],
  lat: c.location.coordinates[1],
  lng: c.location.coordinates[0],
  locationPrecision: c.locationPrecision || 'approximate',
  verified: !!c.verified,
  lastChecked: c.lastChecked ? new Date(c.lastChecked).toISOString() : null,
  source: { label: c.source.label, url: c.source.url },
  osmData: !!c.osmData,
  notes: c.notes || '',
}));
if (new Set(clinics.map((c) => c.id)).size !== clinics.length) fail('Duplicate clinic slugs in the seed data.');
fs.mkdirSync(B('data'), { recursive: true });
fs.writeFileSync(B('data/clinics.json'), `${JSON.stringify(clinics, null, 2)}\n`);
console.log(`  ${clinics.length} clinics`);

// ── 2c. Shared frontend code ──
step('Copying the Vet Locator page, maps, cards and theme');
const F = (p) => path.join(OUT, 'frontend', p);
const SHARED_FRONTEND = [
  'src/pages/VetLocator.jsx',
  'src/components/vets/ClinicCard.jsx',
  'src/components/vets/ClinicMap.jsx',
  'src/components/vets/ClinicMapLite.jsx',
  'src/components/vets/GoogleClinicMap.jsx',
  'src/components/vets/mapStyle.js',
  'src/components/vets/google/googleMaps.js',
  'src/components/ui/States.jsx',
  'src/components/ui/ErrorBoundary.jsx',
  'src/api/http.js',
  'src/api/clinics.js',
  'src/api/geo.js',
  'src/utils/clinics.js',
  'src/utils/clinicMerge.js',
  'src/utils/mapSupport.js',
  'src/theme/applyTheme.js',
  'src/theme/color.js',
  'src/theme/palette.js',
  'src/theme/statusPalette.js',
  'src/hooks/usePageTitle.js',
  'src/index.css',
  'tailwind.config.js',
  'postcss.config.js',
];
// Shared files are copied unchanged (each already starts with its own header comment)
for (const file of SHARED_FRONTEND) copy(path.join(CLIENT, file), F(file));
copy(path.join(CLIENT, 'src/theme/ThemeContext.jsx'), F('src/theme/ThemeContext.jsx'), replaceExact([
  ["import { useAuth } from '../context/AuthContext'",
    '// Standalone Vet Locator: there is no login, so there is never a signed-in user and the\n'
    + '// theme is only kept in this browser (localStorage).\nconst useAuth = () => ({ user: null })'],
]));
copy(path.join(CLIENT, 'index.html'), F('index.html'), replaceExact([
  ['<title>Smart Pet Care System</title>', '<title>Vet Locator · Smart Pet Care System</title>'],
]));

const clientPkg = JSON.parse(fs.readFileSync(path.join(CLIENT, 'package.json'), 'utf8'));
const pick = (deps, names) => Object.fromEntries(names.map((n) => {
  if (!deps?.[n]) fail(`frontend/package.json has no ${n}`);
  return [n, deps[n]];
}));
fs.writeFileSync(F('package.json'), `${JSON.stringify({
  name: 'vet-locator-frontend',
  private: true,
  description: 'Source of the standalone Vet Locator website. Only needed to change and rebuild it: npm install, then npm run build (output: dist/).',
  type: 'module',
  scripts: { dev: 'vite', build: 'vite build' },
  dependencies: pick(clientPkg.dependencies, ['react', 'react-dom', 'react-router-dom', 'lucide-react', 'maplibre-gl', 'react-map-gl', 'supercluster', 'leaflet', 'react-leaflet']),
  devDependencies: pick(clientPkg.devDependencies, ['vite', '@vitejs/plugin-react', 'tailwindcss', 'postcss', 'autoprefixer']),
}, null, 2)}\n`);
fs.writeFileSync(F('vite.config.js'), `/**
 * Build settings for the standalone Vet Locator website (output: dist/, served by backend/server.js).
 * For development: start the backend (START.bat or npm start in the package folder), then
 * "npm run dev" here; requests to /api go to the backend on port 5173.
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // maplibre-gl (~1.1 MB) is its own chunk, loaded only when our 3D map opens
  build: { chunkSizeWarningLimit: 1200 },
  // maplibre-gl loads its worker from next to itself; pre-bundling would move the file
  optimizeDeps: { exclude: ['maplibre-gl'] },
  server: { port: 5174, proxy: { '/api': 'http://localhost:5173' } },
})
`);

// ── 3. Root package.json (server dependencies only) ──
const serverPkg = JSON.parse(fs.readFileSync(path.join(SERVER, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(OUT, 'package.json'), `${JSON.stringify({
  name: 'vet-locator-standalone',
  version: '1.0.0',
  private: true,
  description: 'Smart Pet Care System Vet Locator as a standalone app (Node.js only, no database, no login)',
  type: 'module',
  engines: { node: '>=20.12' },
  scripts: {
    start: 'node backend/server.js',
    'map:warm': 'node backend/scripts/warm-map-cache.mjs',
  },
  dependencies: pick(serverPkg.dependencies, ['express', 'express-rate-limit']),
}, null, 2)}\n`);

// ── 4. Build the website with the main client's tools ──
// The build runs in a temporary folder inside frontend/, so imports resolve to frontend/node_modules.
step('Building the website (Vite)');
const BUILD = path.join(CLIENT, '.vets-standalone-build');
fs.rmSync(BUILD, { recursive: true, force: true });
fs.cpSync(path.join(OUT, 'frontend'), BUILD, { recursive: true });
const vite = spawnSync(process.execPath, [path.join(CLIENT, 'node_modules/vite/bin/vite.js'), 'build',
  '--outDir', F('dist'), '--emptyOutDir', '--logLevel', 'warn'], { cwd: BUILD, stdio: 'inherit' });
fs.rmSync(BUILD, { recursive: true, force: true });
if (vite.status !== 0) fail('The website build failed (see above).');

// ── 5. Lock file, so SETUP.bat installs exactly these package versions ──
step('Writing package-lock.json');
const npmCli = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const lock = spawnSync(process.execPath, [npmCli, 'install', '--package-lock-only', '--omit=dev', '--no-audit', '--no-fund', '--loglevel=error'],
  { cwd: OUT, stdio: 'inherit' });
if (lock.status !== 0) console.warn('  (no lock file: offline? SETUP.bat will still install the packages)');

// ── 6. Safety checks: no secrets, no installed packages, no settings file ──
step('Checking the package');
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})(OUT);
const rel = (p) => path.relative(OUT, p).split(path.sep).join('/');
const banned = files.filter((p) => /(^|\/)(node_modules|map-cache)\//.test(rel(p)) || /(^|\/)\.env$/.test(rel(p)));
if (banned.length) fail(`Must not be shipped: ${banned.map(rel).join(', ')}`);
const keyLike = /AIza[0-9A-Za-z_-]{20,}/;
const leaks = files.filter((p) => keyLike.test(fs.readFileSync(p, 'latin1')));
if (leaks.length) fail(`Something that looks like a Google key was found in: ${leaks.map(rel).join(', ')}`);

// ── 6b. Client build only (--with-key): a ready .env with the Google key from backend/.env ──
// This is the ONLY file allowed to contain the key. The output folder is git-ignored, so the
// key never reaches git; SETUP.bat and START.bat never overwrite an existing .env.
if (WITH_KEY) {
  step('Adding a ready .env with the Google Maps key (client build)');
  const serverEnv = fs.readFileSync(path.join(SERVER, '.env'), 'utf8');
  const value = (name) => (serverEnv.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1] || '').trim().replace(/^["']|["']$/g, '');
  const key = value('GOOGLE_MAPS_API_KEY') || value('GOOGLE_PLACES_API_KEY');
  if (!key) fail('backend/.env has no GOOGLE_MAPS_API_KEY (or GOOGLE_PLACES_API_KEY) to put in the client .env.');
  const template = fs.readFileSync(path.join(OUT, '.env.example'), 'utf8');
  if (!/^GOOGLE_MAPS_API_KEY=$/m.test(template)) fail('.env.example has no empty GOOGLE_MAPS_API_KEY= line.');
  const envText = template
    .replace(/^# Vet Locator settings\..*$/m, '# Vet Locator settings, ready to use: the Google Maps key is already filled in.\n'
      + '# SETUP.bat and START.bat never overwrite this file.')
    .replace(/^GOOGLE_MAPS_API_KEY=$/m, () => `GOOGLE_MAPS_API_KEY=${key}`)
    .replace(/\n/g, '\r\n'); // Notepad-friendly line endings
  fs.writeFileSync(path.join(OUT, '.env'), envText);
  const ignored = spawnSync('git', ['check-ignore', '-q', path.join(OUT, '.env')], { cwd: ROOT });
  if (ignored.status !== 0) fail('vet-locator-standalone/.env is not git-ignored; refusing to continue.');
  console.log('  .env written (key not shown); it is git-ignored');
}

// ── 7. Zip on the Desktop ──
step('Creating the zip');
const ps = spawnSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetFolderPath('Desktop')"], { encoding: 'utf8' });
const desktop = ps.status === 0 && ps.stdout.trim() ? ps.stdout.trim() : path.join(process.env.USERPROFILE || ROOT, 'Desktop');
const zip = path.join(desktop, 'vet-locator-standalone.zip');
fs.rmSync(zip, { force: true });
// Windows' own tar (bsdtar) writes standard zip files; the marker file is left out
const tar = spawnSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'),
  ['-a', '-c', '-f', zip, '--exclude', MARKER, '-C', ROOT, 'vet-locator-standalone'], { stdio: 'inherit' });
if (tar.status !== 0) fail('Could not create the zip.');

const mb = (fs.statSync(zip).size / 1024 / 1024).toFixed(2);
console.log(`\n✔ ${path.relative(ROOT, OUT)}/ (${files.length} files)`);
console.log(`✔ ${zip} (${mb} MB)`);
console.log(WITH_KEY
  ? '  Client build: includes a ready .env with the Google Maps key. Share this zip only with the client.'
  : '  No .env inside: Google Maps stays off until a key is added to .env.');
console.log('  Recipient: unzip, double-click SETUP.bat once, then START.bat.\n');
