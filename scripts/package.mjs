/**
 * Creates a clean handover zip:  npm run package
 *
 * Uses `git archive`, so the zip contains exactly the committed files. Everything that is
 * git-ignored is automatically left out: node_modules, ai-model/.venv, downloaded models,
 * uploaded photos, .env files, evaluation photos/results, the client's PDF and the analysis notes.
 * Output: ../smart-pet-care-handover-<YYYY-MM-DD>.zip (next to the project folder).
 */
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });

if (git(['--version']).status !== 0) {
  console.error('Git is required to create the package: https://git-scm.com/download/win');
  process.exit(1);
}

const dirty = git(['status', '--porcelain']).stdout.trim();
if (dirty) {
  console.error('There are uncommitted changes. Commit them first so they are included in the package:\n');
  console.error(dirty.split('\n').map((l) => `  ${l}`).join('\n'));
  process.exit(1);
}

// Safety net: none of these may be tracked by git
const FORBIDDEN = [/(^|\/)node_modules\//, /(^|\/)\.venv\//, /^ai-model\/models\//, /^backend\/uploads\//, /^backend\/map-cache\//,
  /(^|\/)\.env$/, /^(?!PROJECT_GUIDE\.pdf$).*\.pdf$/i, /^PROJECT_ANALYSIS\.md$/, /^ai-model\/evaluation\/results\//,
  /^ai-model\/evaluation\/eval-data\/.*\.(jpe?g|png|webp)$/i];
const tracked = git(['ls-files']).stdout.split('\n').filter(Boolean);
const leaked = tracked.filter((f) => FORBIDDEN.some((re) => re.test(f)));
if (leaked.length) {
  console.error('These files should not be shipped but are tracked by git:\n' + leaked.map((f) => `  ${f}`).join('\n'));
  process.exit(1);
}

const date = new Date().toISOString().slice(0, 10);
const out = path.resolve(root, '..', `smart-pet-care-handover-${date}.zip`);
const res = git(['archive', '--format=zip', '--prefix=smart-pet-care/', '-o', out, 'HEAD']);
if (res.status !== 0) {
  console.error('git archive failed:', res.stderr);
  process.exit(1);
}

const sizeMb = (statSync(out).size / 1024 / 1024).toFixed(2);
console.log(`✔ Created ${out}`);
console.log(`  ${tracked.length} files, ${sizeMb} MB (no node_modules, .venv, models, uploads, .env, PDF).`);
console.log('  The recipient unzips it and runs:  npm run setup   then   npm run dev');
