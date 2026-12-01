/**
 * Pre-flight check used by START.bat before it runs `npm run dev`:
 *   1. setup has been done (npm packages installed, backend/.env exists)
 *   2. MongoDB is reachable; if the Windows "MongoDB" service is stopped it is started
 *      (Windows asks for administrator permission once)
 *   3. ports 5000 (API) and 5173 (website) are free
 * Exits with code 1 and a plain-English message when something needs fixing.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';

const fail = (lines) => {
  console.log('');
  [].concat(lines).forEach((line, i) => console.log(`  ${i === 0 ? '✖' : ' '} ${line}`));
  console.log('');
  process.exit(1);
};

/** Resolves true if something accepts TCP connections on host:port within 2 s. */
function canConnect(host, port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (result) => { socket.destroy(); resolve(result); };
    socket.setTimeout(2000, () => done(false));
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 1. Setup done? ─────────────────────────────────────────────────────────
const needed = ['node_modules', 'backend/node_modules', 'frontend/node_modules', 'backend/.env'];
const missing = needed.filter((p) => !existsSync(path.join(root, p)));
if (missing.length) {
  fail(['Setup has not been completed (missing: ' + missing.join(', ') + ').',
    'Double-click SETUP.bat first, then START.bat again.']);
}

// ── 2. MongoDB ─────────────────────────────────────────────────────────────
const envText = readFileSync(path.join(root, 'backend', '.env'), 'utf8');
const uri = (envText.match(/^MONGO_URI=(.*)$/m)?.[1] || '').trim();
if (!uri.startsWith('mongodb+srv://')) {
  // Plain mongodb:// address (local MongoDB by default)
  const m = uri.match(/^mongodb:\/\/(?:[^@/]+@)?([^:/?]+)(?::(\d+))?/);
  const host = m ? m[1] : '127.0.0.1';
  const port = m && m[2] ? Number(m[2]) : 27017;

  if (!(await canConnect(host, port))) {
    const query = isWin ? spawnSync('sc', ['query', 'MongoDB'], { encoding: 'utf8' }).stdout || '' : '';
    if (/STOPPED/.test(query)) {
      console.log('  MongoDB is stopped. Starting it (Windows may ask for permission)...');
      // Without administrator rights `net start` fails, so ask Windows to elevate just this command
      const direct = spawnSync('net', ['start', 'MongoDB'], { encoding: 'utf8' });
      if (direct.status !== 0) {
        spawnSync('powershell', ['-NoProfile', '-Command',
          "Start-Process -FilePath net -ArgumentList 'start','MongoDB' -Verb RunAs -Wait -WindowStyle Hidden"],
        { stdio: 'ignore' });
      }
      for (let i = 0; i < 10 && !(await canConnect(host, port)); i++) await wait(1500);
    }
    if (!(await canConnect(host, port))) {
      fail([`MongoDB is not running on ${host}:${port}.`,
        query ? 'Open Services (Win + R, type services.msc), find "MongoDB" and click Start.'
          : 'MongoDB does not seem to be installed. Run SETUP.bat again to install it.']);
    }
  }
  console.log(`  ✔ MongoDB is running on ${host}:${port}`);
}

// ── 3. Ports ───────────────────────────────────────────────────────────────
const apiPort = Number((envText.match(/^PORT=(\d+)/m) || [])[1] || 5000);
for (const [port, what] of [[apiPort, 'the API server'], [5173, 'the website']]) {
  if (await canConnect('127.0.0.1', port)) {
    fail([`Port ${port} (needed by ${what}) is already in use.`,
      'If Smart Pet Care System is already running in another window, use that window (http://localhost:5173).',
      'Otherwise close that window or the other program, then start again.']);
  }
}
console.log('  ✔ Ports are free');
