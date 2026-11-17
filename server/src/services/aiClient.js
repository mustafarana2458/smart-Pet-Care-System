/**
 * Client for the Python AI service. The browser never talks to it directly.
 * Converts every failure mode into an HttpError with a user-friendly message:
 *   service not running → 503, too slow → 504, not a cat/dog → 422, bad image → 400.
 */
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/**
 * @param {{ buffer: Buffer, ext: string }} image validated upload (see middleware/upload.js)
 * @returns {Promise<object>} prediction: { species, breed, confidence, top3, lowConfidence, ... }
 */
export async function predictBreed(image) {
  const form = new FormData();
  form.append('image', new Blob([image.buffer], { type: MIME[image.ext] }), `upload.${image.ext}`);

  let res;
  try {
    res = await fetch(`${env.AI_SERVICE_URL}/predict`, {
      method: 'POST',
      body: form,
      headers: env.AI_SERVICE_TOKEN ? { 'X-Service-Token': env.AI_SERVICE_TOKEN } : undefined,
      signal: AbortSignal.timeout(env.AI_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError') {
      throw new HttpError(504, 'The AI service took too long to respond. Please try again.');
    }
    console.error(`[ai] Cannot reach AI service at ${env.AI_SERVICE_URL}: ${err.cause?.code || err.message}`);
    throw new HttpError(503, 'The AI service is not running. Please start it and try again.', { code: 'AI_OFFLINE' });
  }

  const body = await res.json().catch(() => ({}));
  if (res.ok) return body;

  switch (body.code) {
    case 'NOT_A_PET':
      throw new HttpError(422, body.message, { code: 'NOT_A_PET' });
    case 'INVALID_IMAGE':
      throw new HttpError(400, 'The file could not be read as an image.', { code: 'INVALID_IMAGE' });
    case 'IMAGE_TOO_LARGE':
      throw new HttpError(413, body.message, { code: 'IMAGE_TOO_LARGE' });
    case 'MODELS_NOT_READY':
      throw new HttpError(503, body.message, { code: 'AI_LOADING' });
    default:
      console.error('[ai] Unexpected AI service response', res.status, body);
      if (res.status === 401) {
        throw new HttpError(502, 'The AI service rejected the request (check AI_SERVICE_TOKEN on both sides).');
      }
      throw new HttpError(502, 'The AI service returned an unexpected error. Please try again.');
  }
}

/** Lightweight status check used by GET /api/detections/status. */
export async function aiStatus() {
  try {
    const res = await fetch(`${env.AI_SERVICE_URL}/health`, { signal: AbortSignal.timeout(3000) });
    const body = await res.json();
    return { status: body.status === 'ready' ? 'ready' : body.status || 'error' };
  } catch {
    return { status: 'offline' };
  }
}
