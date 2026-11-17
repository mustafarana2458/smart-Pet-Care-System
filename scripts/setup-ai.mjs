/**
 * One-time setup of the Python AI service (Windows, macOS, Linux):
 *   1. create ai-service/.venv (Python 3.13 via the Windows "py" launcher when available)
 *   2. install requirements (CPU-only PyTorch)
 *   3. download the models
 * Usage: npm run setup:ai
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const aiDir = path.join(root, 'ai-service');
const isWin = process.platform === 'win32';
const venvPython = path.join(aiDir, '.venv', isWin ? 'Scripts/python.exe' : 'bin/python');

function run(cmd, args, label) {
  console.log(`\n> ${label}`);
  const res = spawnSync(cmd, args, { cwd: aiDir, stdio: 'inherit' });
  if (res.error || res.status !== 0) {
    console.error(`\n✖ Failed: ${label}`);
    if (res.error?.code === 'ENOENT') console.error(`  "${cmd}" was not found. Is Python 3.13 installed and on PATH?`);
    process.exit(1);
  }
}

if (!existsSync(venvPython)) {
  if (isWin) run('py', ['-3.13', '-m', 'venv', '.venv'], 'Creating virtual environment (py -3.13)');
  else run('python3', ['-m', 'venv', '.venv'], 'Creating virtual environment (python3)');
} else {
  console.log('Virtual environment already exists: ai-service/.venv');
}

run(venvPython, ['-m', 'pip', 'install', '--upgrade', 'pip'], 'Upgrading pip');
run(venvPython, ['-m', 'pip', 'install', '-r', 'requirements.txt'], 'Installing packages (CPU PyTorch, ~1 GB, may take a while)');
run(venvPython, ['-m', 'app.download_models'], 'Downloading models (~450 MB, one time)');

console.log('\n✔ AI service is ready. Start everything with: npm run dev\n');
