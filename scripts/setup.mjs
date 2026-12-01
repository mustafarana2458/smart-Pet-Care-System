/**
 * One-time project setup:  npm run setup
 *
 *  1. Checks Node.js, MongoDB and Python 3.13 (with download links if missing)
 *  2. Installs all npm packages (root, backend, frontend)
 *  3. Creates backend/.env and ai-model/.env with generated secrets (never overwrites)
 *  4. Sets up the Python AI environment and downloads the models
 *  5. Loads the content into MongoDB (health guide, vet clinics, breed profiles)
 *
 * Safe to run again: finished steps are skipped or simply repeated.
 * After this, daily use is just:  npm run dev
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const LINKS = {
  node: 'https://nodejs.org/en/download (LTS version)',
  mongo: 'https://www.mongodb.com/try/download/community (Windows MSI, keep "Install MongoD as a Service" ticked)',
  python: 'https://www.python.org/downloads/ (Python 3.13, tick "Add python.exe to PATH" and keep the "py launcher")',
};

const ok = (msg) => console.log(`  ✔ ${msg}`);
const warn = (msg) => console.log(`  ⚠ ${msg}`);
const fail = (msg) => console.log(`  ✖ ${msg}`);
const step = (msg) => console.log(`\n▶ ${msg}`);

/**
 * On Windows, npm/py are .cmd/.exe launchers that need a shell. Node warns (DEP0190) when
 * arguments are passed separately with shell: true, so the shell gets one command string.
 * All arguments used in this script are fixed words without spaces.
 */
function spawnCmd(cmd, args, opts) {
  const shell = opts.shell ?? isWin;
  return shell ? spawnSync([cmd, ...args].join(' '), { ...opts, shell: true }) : spawnSync(cmd, args, { ...opts, shell: false });
}

function run(cmd, args, opts = {}) {
  const res = spawnCmd(cmd, args, { cwd: root, stdio: 'inherit', ...opts });
  return !res.error && res.status === 0;
}

function capture(cmd, args) {
  const res = spawnCmd(cmd, args, { cwd: root, encoding: 'utf8' });
  return res.error || res.status !== 0 ? null : `${res.stdout || ''}${res.stderr || ''}`.trim();
}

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

function mongoTarget() {
  // Use the address from backend/.env if it is a plain local/remote mongodb:// URI
  const envFile = path.join(root, 'backend', '.env');
  const uri = existsSync(envFile) ? (readFileSync(envFile, 'utf8').match(/^MONGO_URI=(.*)$/m)?.[1] || '').trim() : '';
  if (uri.startsWith('mongodb+srv://')) return { atlas: true };
  const m = uri.match(/^mongodb:\/\/(?:[^@/]+@)?([^:/?]+)(?::(\d+))?/);
  return { host: m ? m[1] : '127.0.0.1', port: m && m[2] ? Number(m[2]) : 27017 };
}

/** Replace an empty `KEY=` line in an env file. */
function fillEnv(text, key, value) {
  return text.replace(new RegExp(`^${key}=\\s*$`, 'm'), `${key}=${value}`);
}

async function main() {
  console.log('\nSmart Pet Care System: setup\n=====================');
  const missing = [];

  // ── 1. Requirements ──────────────────────────────────────────────────────
  step('Checking requirements');
  const [major, minor] = process.versions.node.split('.').map(Number);
  const nodeOk = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22;
  if (nodeOk) ok(`Node.js ${process.versions.node}`);
  else {
    fail(`Node.js ${process.versions.node} is too old (need 20.19+ or 22.12+). Download: ${LINKS.node}`);
    process.exit(1);
  }

  const target = mongoTarget();
  let mongoOk = false;
  if (target.atlas) {
    warn('backend/.env points to MongoDB Atlas; the connection is checked when seeding.');
    mongoOk = true;
  } else {
    mongoOk = await canConnect(target.host, target.port);
    if (mongoOk) ok(`MongoDB is running on ${target.host}:${target.port}`);
    else {
      const service = isWin ? capture('sc', ['query', 'MongoDB']) : null;
      if (service && /STOPPED/.test(service)) {
        fail('MongoDB is installed but the "MongoDB" service is stopped.');
        console.log('      Start it: open "Services" (services.msc) → MongoDB → Start,');
        console.log('      or in an Administrator terminal run:  net start MongoDB');
      } else {
        fail(`MongoDB is not running on ${target.host}:${target.port}. Download: ${LINKS.mongo}`);
      }
      missing.push('MongoDB (content was not loaded; run "npm run seed" once MongoDB is running)');
    }
  }

  const pythonVersion = isWin ? capture('py', ['-3.13', '--version']) : capture('python3', ['--version']);
  const pythonOk = !!pythonVersion && /3\.13/.test(pythonVersion);
  if (pythonOk) ok(pythonVersion);
  else {
    fail(`Python 3.13 not found. Download: ${LINKS.python}`);
    missing.push('Python 3.13 (AI breed detection was not set up; run "npm run setup:ai" after installing it)');
  }

  // ── 2. npm packages ──────────────────────────────────────────────────────
  step('Installing npm packages (root, backend, frontend)');
  for (const dir of ['.', 'backend', 'frontend']) {
    if (!run(npmCmd, ['install', '--no-audit', '--no-fund'], { cwd: path.join(root, dir) })) {
      fail(`npm install failed in ${dir}. Check your internet connection and run "npm run setup" again.`);
      process.exit(1);
    }
  }
  ok('Packages installed');

  // ── 3. .env files ────────────────────────────────────────────────────────
  step('Creating configuration files');
  const serverEnv = path.join(root, 'backend', '.env');
  const aiEnv = path.join(root, 'ai-model', '.env');
  const token = randomBytes(24).toString('hex');
  if (existsSync(serverEnv)) ok('backend/.env already exists (left unchanged)');
  else {
    let text = readFileSync(path.join(root, 'backend', '.env.example'), 'utf8');
    text = fillEnv(text, 'JWT_SECRET', randomBytes(48).toString('hex'));
    // Reuse the AI service's token if its .env already exists, otherwise generate one
    const aiToken = existsSync(aiEnv)
      ? (readFileSync(aiEnv, 'utf8').match(/^AI_SERVICE_TOKEN=(.*)$/m)?.[1] || '').trim()
      : token;
    text = fillEnv(text, 'AI_SERVICE_TOKEN', aiToken);
    writeFileSync(serverEnv, text);
    ok('backend/.env created (local MongoDB, generated JWT secret and AI service token)');
  }
  if (existsSync(aiEnv)) ok('ai-model/.env already exists (left unchanged)');
  else {
    const serverToken = readFileSync(serverEnv, 'utf8').match(/^AI_SERVICE_TOKEN=(.*)$/m)?.[1]?.trim() || '';
    let text = readFileSync(path.join(root, 'ai-model', '.env.example'), 'utf8');
    text = fillEnv(text, 'AI_SERVICE_TOKEN', serverToken); // both sides must use the same token
    writeFileSync(aiEnv, text);
    ok('ai-model/.env created (same service token as the server)');
  }
  if (!existsSync(path.join(root, 'frontend', '.env'))) {
    copyFileSync(path.join(root, 'frontend', '.env.example'), path.join(root, 'frontend', '.env'));
    ok('frontend/.env created (defaults)');
  }

  // ── 4. AI service ────────────────────────────────────────────────────────
  if (pythonOk) {
    step('Setting up the AI service (Python environment + models, ~1.5 GB the first time)');
    if (run(process.execPath, [path.join(root, 'scripts', 'setup-ai.mjs')], { shell: false })) ok('AI service ready');
    else missing.push('AI service setup failed (see the messages above; run "npm run setup:ai" to retry)');
  } else {
    step('Skipping the AI service (Python 3.13 missing)');
  }

  // ── 5. Content ───────────────────────────────────────────────────────────
  if (mongoOk) {
    step('Loading content into MongoDB (health guide, vet clinics, breed profiles, admin account)');
    if (run(npmCmd, ['run', 'seed', '--prefix', 'backend'])) ok('Content loaded');
    else missing.push('Loading content failed (check that MongoDB is running, then run "npm run seed")');
  } else {
    step('Skipping content loading (MongoDB not running)');
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log('\n=====================');
  if (missing.length) {
    console.log('Setup finished with some steps skipped:');
    for (const m of missing) console.log(`  - ${m}`);
    console.log('\nFix the items above and run "npm run setup" again.\n');
    process.exitCode = 1;
  } else {
    console.log('✔ Setup complete.\n');
    console.log('  Optional demo account:  npm run seed:demo');
    console.log('  Admin Panel account:    created by the content step (npm run seed:admin resets it)');
    console.log('  Start the app:          npm run dev   → open http://localhost:5173\n');
  }
}

main().catch((err) => {
  console.error('\nSetup failed:', err.message);
  process.exit(1);
});
