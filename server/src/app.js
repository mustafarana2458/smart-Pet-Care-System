/**
 * Express application (no network listening here, so tests can import it directly).
 */
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { HttpError } from './utils/httpError.js';
import { UPLOAD_ROOT, PUBLIC_PREFIX } from './services/storage/localStorage.js';

export function createApp() {
  const app = express();

  // Needed behind a hosting proxy (Render, Railway, ...) so rate limiting sees real client IPs.
  if (env.isProduction) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / non-browser requests (no Origin header) and the configured client URLs.
        if (!origin || env.CLIENT_ORIGINS.includes(origin)) return callback(null, true);
        return callback(new HttpError(403, `Origin ${origin} is not allowed.`));
      },
      credentials: true, // allow the auth cookie
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Uploaded images (local storage driver). File names are random UUIDs, so URLs are
  // unguessable; `fallthrough: false` returns 404 for missing files instead of hitting routes.
  app.use(
    PUBLIC_PREFIX,
    helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }), // allow <img> from the client's origin
    express.static(UPLOAD_ROOT, { fallthrough: false, index: false, dotfiles: 'deny', maxAge: '7d' })
  );

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
