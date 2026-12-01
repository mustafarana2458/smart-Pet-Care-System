/**
 * Standalone Vet Locator server (Node.js + Express, no database, no login).
 *
 * One process serves everything on http://localhost:5173:
 *   /                    the Vet Locator website (prebuilt, in frontend/dist)
 *   /api/clinics...      our 85 stored clinics (from data/clinics.json)
 *   /api/geo/...         Google Maps browser key, OpenStreetMap area search, OSRM routes
 *   /api/map/...         map tiles and fonts for our own map (cached on disk)
 *
 * Start: START.bat (double-click), or "npm start". "--open" opens the browser when ready.
 */
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import express from 'express';
import { env, PACKAGE_ROOT } from './config.js';
import { listClinics, listAreas, listCities, clinics } from './clinicsStore.js';
import geoRoutes from './routes/geo.routes.js';
import mapRoutes from './routes/map.routes.js';
import { HttpError } from './utils/httpError.js';

const FRONTEND = path.join(PACKAGE_ROOT, 'frontend', 'dist');
const app = express();
app.disable('x-powered-by');

// ── API ──
const api = express.Router();
const wrap = (fn) => (req, res, next) => { try { res.json(fn(req.query)); } catch (err) { next(err); } };
api.get('/clinics', wrap(listClinics));
api.get('/clinics/areas', wrap(listAreas));
api.get('/clinics/cities', wrap(listCities));
api.use('/geo', geoRoutes);
api.use('/map', mapRoutes);
api.use((_req, _res, next) => next(new HttpError(404, 'Not found.')));
app.use('/api', api);

// ── Website (single-page app: every other path returns index.html) ──
app.use(express.static(FRONTEND, {
  index: false,
  maxAge: '1h',
  // The 3D map's worker is an .mjs file; browsers only run it when it is labelled as JavaScript
  setHeaders: (res, file) => { if (file.endsWith('.mjs')) res.setHeader('Content-Type', 'text/javascript; charset=utf-8'); },
}));
app.get('*', (_req, res) => res.sendFile(path.join(FRONTEND, 'index.html')));

// ── Errors: JSON with a friendly message, never a stack trace ──
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('[api]', err.message);
  res.status(status).json({ message: status >= 500 ? 'The server had a problem. Please try again.' : err.message });
});

if (!fs.existsSync(path.join(FRONTEND, 'index.html'))) {
  console.error('\n[vets] The website files are missing (frontend/dist). Please unzip the package again.\n');
  process.exit(1);
}

/** The laptop's Wi-Fi/LAN address, so phones on the same network can open the app. */
function lanAddress() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) return a.address;
  }
  return null;
}

const server = app.listen(env.PORT, () => {
  const url = `http://localhost:${env.PORT}`;
  const lan = lanAddress();
  console.log('\n  Smart Pet Care System - Vet Locator is running\n');
  console.log(`  On this laptop:   ${url}`);
  if (lan) console.log(`  On a phone:       http://${lan}:${env.PORT}  (same Wi-Fi)`);
  console.log(`  Clinics loaded:   ${clinics.length}`);
  console.log(env.GOOGLE_KEY
    ? '  Google Maps:      enabled (opens on the Google map; falls back to our map if Google fails)'
    : '  Google Maps:      disabled (no key in .env), using our own clinic map');
  console.log('\n  Keep this window open while using the app. Press Ctrl + C to stop.\n');
  if (process.argv.includes('--open') && process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n[vets] Port ${env.PORT} is already in use: the Vet Locator may already be running.`);
    console.error(`       Open http://localhost:${env.PORT} in the browser, or close the other window first.`);
    console.error('       (You can also choose another port with PORT=... in the .env file.)\n');
  } else {
    console.error('\n[vets] The server could not start:', err.message, '\n');
  }
  process.exit(1);
});
