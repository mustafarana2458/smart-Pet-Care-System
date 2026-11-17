/**
 * 404 + central error handler. Always responds with JSON: { message, ...details }.
 * Internal error details are only logged, never sent to the client in production.
 */
import mongoose from 'mongoose';
import { HttpError } from '../utils/httpError.js';
import { env } from '../config/env.js';

export function notFound(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, ...(err.details || {}) });
  }

  // Static file errors from express.static: missing file (404) or blocked path (403)
  if (err?.status === 404 || err?.statusCode === 404) {
    return res.status(404).json({ message: 'File not found.' });
  }
  if (err?.status === 403 || err?.statusCode === 403) {
    return res.status(403).json({ message: 'Forbidden.' });
  }

  // Malformed JSON body
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body.' });
  }

  // Mongo duplicate key (e.g. unique email)
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `This ${field} is already in use.`,
      errors: { [field]: `This ${field} is already in use.` },
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: 'Validation failed.', errors });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: `Invalid ${err.path}.` });
  }

  // Database unreachable while handling a request
  if (err?.name?.startsWith('MongoServerSelection') || err?.name === 'MongoNetworkError') {
    console.error('[db]', err.message);
    return res.status(503).json({ message: 'Database is unavailable. Please try again shortly.' });
  }

  console.error('[error]', err);
  res.status(500).json({
    message: 'Something went wrong on our side. Please try again.',
    ...(env.isProduction ? {} : { debug: err?.message }),
  });
}
