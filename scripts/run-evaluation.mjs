/**
 * npm run evaluate [-- --data <folder>]
 * Runs ai-service/evaluation/evaluate.py with the project's Python environment, installing
 * the chart package (matplotlib) the first time.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const aiDir = path.join(root, 'ai-service');
const python = path.join(aiDir, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

if (!existsSync(python)) {
  console.error('The AI service is not set up yet. Run "npm run setup" (or "npm run setup:ai") first.');
  process.exit(1);
}

const hasMatplotlib = spawnSync(python, ['-c', 'import matplotlib'], { cwd: aiDir }).status === 0;
if (!hasMatplotlib) {
  console.log('Installing chart package (matplotlib), one time...');
  const res = spawnSync(python, ['-m', 'pip', 'install', '-r', 'requirements-eval.txt'], { cwd: aiDir, stdio: 'inherit' });
  if (res.status !== 0) console.log('Could not install matplotlib: results will be written without PNG charts.');
}

const res = spawnSync(python, ['-m', 'evaluation.evaluate', ...process.argv.slice(2)], { cwd: aiDir, stdio: 'inherit' });
process.exit(res.status ?? 1);
