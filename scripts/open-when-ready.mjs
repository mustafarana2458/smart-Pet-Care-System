/**
 * Used by START.bat: waits (up to 3 minutes) until BOTH the website (http://localhost:5173)
 * and the API behind it (/api/health through the website's proxy, database connected) answer,
 * then opens the website in the default browser. Runs alongside `npm run dev`.
 *
 * Waiting for the API matters: the website is usually ready a few seconds before the API.
 * Opening the browser earlier made the first sign-in after a start fail ("sign in twice" bug).
 */
import { spawn } from 'node:child_process';

const URL = 'http://localhost:5173';

async function ready() {
  const page = await fetch(URL, { signal: AbortSignal.timeout(2000) });
  if (!page.ok) return false;
  const api = await fetch(`${URL}/api/health`, { signal: AbortSignal.timeout(2000) });
  if (!api.ok) return false;
  const body = await api.json().catch(() => ({}));
  return body.database === 'connected';
}

for (let i = 0; i < 90; i++) {
  try {
    if (await ready()) {
      // "start" is a cmd.exe built-in; the empty "" is the window title argument it expects
      if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '""', URL], { stdio: 'ignore', detached: true }).unref();
      process.exit(0);
    }
  } catch {
    // Not up yet
  }
  await new Promise((r) => setTimeout(r, 2000));
}
console.log(`\n  The app did not start within 3 minutes. Check the messages above, then open ${URL} yourself.\n`);
