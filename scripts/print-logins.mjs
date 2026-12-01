/**
 * Prints the demo and admin logins (used by SETUP.bat and START.bat).
 * The admin login comes from ADMIN_EMAIL / ADMIN_PASSWORD in backend/.env when they are set,
 * otherwise the demo defaults (the same values `npm run seed:admin` uses).
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, 'backend', '.env');
const envText = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
const value = (name, fallback) => {
  const v = (envText.match(new RegExp(`^${name}=(.*)$`, 'm'))?.[1] || '').trim().replace(/^["']|["']$/g, '');
  return v || fallback;
};

console.log('   Demo login:   demo@smartpetcare.test   /   Demo@1234');
console.log(`   Admin login:  ${value('ADMIN_EMAIL', 'admin@smartpetcare.test').toLowerCase()}   /   ${value('ADMIN_PASSWORD', 'Admin@1234')}   (Admin Panel)`);
