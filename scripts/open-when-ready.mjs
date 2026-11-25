/**
 * Used by START.bat: waits (up to 3 minutes) until the website answers on
 * http://localhost:5173, then opens it in the default browser. Runs alongside `npm run dev`.
 */
import { spawn } from 'node:child_process';

const URL = 'http://localhost:5173';

for (let i = 0; i < 90; i++) {
  try {
    const res = await fetch(URL, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      // "start" is a cmd.exe built-in; the empty "" is the window title argument it expects
      if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '""', URL], { stdio: 'ignore', detached: true }).unref();
      process.exit(0);
    }
  } catch {
    // Not up yet
  }
  await new Promise((r) => setTimeout(r, 2000));
}
console.log(`\n  The website did not start within 3 minutes. Check the messages above, then open ${URL} yourself.\n`);
