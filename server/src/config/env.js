/**
 * Loads environment variables from server/.env and validates them once at startup,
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
    .string({ error: 'is required (see server/.env.example)' })
    .min(1, 'is required (see server/.env.example)'),

  // JWT signing secret: long random string, never committed
  JWT_SECRET: z
    .string({ error: 'is required (see server/.env.example)' })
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
  // Folder for the local driver (relative paths are resolved from the server/ folder)
  UPLOAD_DIR: z.string().default('uploads'),
  // Max upload size in megabytes
  MAX_UPLOAD_MB: z.coerce.number().positive().max(20).default(5),

  // Python AI service (breed detection). Only this server calls it.
  AI_SERVICE_URL: z
    .string()
    .default('http://127.0.0.1:8000')
    .transform((v) => v.replace(/\/+$/, '')),
  // Shared secret sent as X-Service-Token; must match AI_SERVICE_TOKEN in ai-service/.env
  AI_SERVICE_TOKEN: z.string().default(''),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),

  // Vet Locator map: this server downloads OpenFreeMap tiles and fonts once and keeps them on
  // disk (relative paths are resolved from the server/ folder), so the map loads at local speed.
  MAP_CACHE_DIR: z.string().default('map-cache'),
  MAP_SOURCE_URL: z
    .string()
    .default('https://tiles.openfreemap.org')
    .transform((v) => v.replace(/\/+$/, '')),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('\n[config] Invalid or missing environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  console.error('\nCopy server/.env.example to server/.env and fill in the values.\n');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  CLIENT_ORIGINS: parsed.data.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean),
  isProduction: parsed.data.NODE_ENV === 'production',
};
