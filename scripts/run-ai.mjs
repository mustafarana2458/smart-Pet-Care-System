/**
 * Starts the Python AI service with the project's virtual environment.
 * If the environment hasn't been set up yet, prints how to do it and exits *without*
 * an error code, so `npm run dev` keeps running the website and API server
 * (breed detection will show "AI service is not running" until it is set up).
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const aiDir = path.join(root, 'ai-service');
const python = path.join(aiDir, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

if (!existsSync(python)) {
  console.log('\n[ai] The AI service is not set up yet, so breed detection is unavailable.');
  console.log('[ai] Run this once in the project root, then restart:  npm run setup:ai\n');
  process.exit(0);
}

const child = spawn(python, ['-m', 'app'], { cwd: aiDir, stdio: 'inherit' });
const stop = () => child.kill();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
child.on('exit', (code) => process.exit(code ?? 0));
