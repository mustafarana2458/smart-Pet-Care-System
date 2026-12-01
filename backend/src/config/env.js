/**
 * Loads environment variables from backend/.env and validates them once at startup,
 * so the rest of the code can import a typed, trusted `env` object.
 * If a required variable is missing the server refuses to start with a clear message.
 */
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),

  // MongoDB connection string (default: local "mongodb://127.0.0.1:27017/smart_pet_care"; Atlas "mongodb+srv://..." also works)
  MONGO_URI: z
    .string({ error: 'is required (see backend/.env.example)' })
    .min(1, 'is required (see backend/.env.example)'),

  // JWT signing secret: long random string, never committed
  JWT_SECRET: z
    .string({ error: 'is required (see backend/.env.example)' })
    .min(32, 'must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // Frontend origin(s) allowed by CORS, comma-separated (e.g. "http://localhost:5173,https://app.example.com")
  CLIENT_URL: z.string().default('http://localhost:5173'),

  // Cookie settings: for a cross-site deployment use COOKIE_SECURE=true and COOKIE_SAMESITE=none
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),

  // File storage for uploaded images. Only "local" exists for now; a cloud driver
  // (e.g. Cloudinary/S3) can be added in services/storage without touching controllers.
  STORAGE_DRIVER: z.enum(['local']).default('local'),
  // Folder for the local driver (relative paths are resolved from the backend/ folder)
  UPLOAD_DIR: z.string().default('uploads'),
  // Max upload size in megabytes
  MAX_UPLOAD_MB: z.coerce.number().positive().max(20).default(5),

  // Python AI service (breed detection). Only this server calls it.
  AI_SERVICE_URL: z
    .string()
    .default('http://127.0.0.1:8000')
    .transform((v) => v.replace(/\/+$/, '')),
  // Shared secret sent as X-Service-Token; must match AI_SERVICE_TOKEN in ai-model/.env
  AI_SERVICE_TOKEN: z.string().default(''),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),

  // Vet Locator map: this server downloads OpenFreeMap tiles and fonts once and keeps them on
  // disk (relative paths are resolved from the backend/ folder), so the map loads at local speed.
  MAP_CACHE_DIR: z.string().default('map-cache'),
  MAP_SOURCE_URL: z
    .string()
    .default('https://tiles.openfreemap.org')
    .transform((v) => v.replace(/\/+$/, '')),

  // Google Maps (Vet Locator "Google Map" mode). This is a BROWSER key: the server hands it to
  // signed-in users' browsers, which load the Maps JavaScript API and Places API (New) with it.
  // Restrict it in Google Cloud Console to your site addresses (HTTP referrers) and to those two
  // APIs. Empty = Google mode off; the Vet Locator then uses our own clinic map.
  // GOOGLE_PLACES_API_KEY is the older name for the same setting and is still accepted.
  GOOGLE_MAPS_API_KEY: z.string().trim().default(''),
  GOOGLE_PLACES_API_KEY: z.string().trim().default(''),
  // Map ID for Google's Advanced Markers. DEMO_MAP_ID works for development; create your own
  // Map ID in Google Cloud Console for production.
  GOOGLE_MAPS_MAP_ID: z.string().trim().default('DEMO_MAP_ID'),

  // "Our Map" mode helpers (free services, called only by this server):
  // area search (OpenStreetMap Nominatim) and in-map driving routes (OSRM).
  NOMINATIM_URL: z.string().default('https://nominatim.openstreetmap.org').transform((v) => v.replace(/\/+$/, '')),
  OSRM_URL: z.string().default('https://router.project-osrm.org').transform((v) => v.replace(/\/+$/, '')),
  // Slow connections are common, so these free services get a little longer than Google's 5 s
  GEO_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),

  // Emails (welcome, email verification, new sign-in alert), sent through Gmail SMTP.
  // SMTP_USER = the Gmail address that sends them; SMTP_PASS = a Gmail App Password (16 letters,
  // spaces are ignored). Both empty = emails are off; sign-up and sign-in work as normal.
  SMTP_USER: z.string().trim().default(''),
  SMTP_PASS: z.string().default('').transform((v) => v.replace(/\s+/g, '')),
  SMTP_HOST: z.string().trim().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  // Sender name shown in the inbox
  EMAIL_FROM_NAME: z.string().trim().default('Smart Pet Care System'),
  // Website address used in email links (default: the first CLIENT_URL)
  APP_URL: z.string().trim().default('').transform((v) => v.replace(/\/+$/, '')),
  // Time zone for the date/time shown in sign-in alerts
  APP_TIMEZONE: z.string().trim().default('Asia/Karachi'),

  // Admin Panel account, created (or its password reset) by `npm run seed` / `npm run seed:admin`.
  // The defaults are for the demo; set your own before going live.
  ADMIN_EMAIL: z.string().trim().toLowerCase().default('admin@smartpetcare.test'),
  ADMIN_PASSWORD: z.string().default('Admin@1234'),
  ADMIN_NAME: z.string().trim().default('Admin'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('\n[config] Invalid or missing environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  console.error('\nCopy backend/.env.example to backend/.env and fill in the values.\n');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  CLIENT_ORIGINS: parsed.data.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean),
  isProduction: parsed.data.NODE_ENV === 'production',
  GOOGLE_KEY: parsed.data.GOOGLE_MAPS_API_KEY || parsed.data.GOOGLE_PLACES_API_KEY,
  APP_URL: parsed.data.APP_URL || parsed.data.CLIENT_URL.split(',')[0].trim().replace(/\/+$/, ''),
};
