/**
 * Image upload handling.
 * - multer keeps the file in memory (max MAX_UPLOAD_MB), then
 * - `detectImageType` checks the file's real signature ("magic bytes"), not just its
 *   name or the browser-reported type, so renamed non-image files are rejected (NFR-07).
 * The validated file is saved later by the controller through the storage service.
 */
import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export const ALLOWED_IMAGE_TYPES = 'JPG, PNG or WebP';

/** Returns 'jpg' | 'png' | 'webp' based on the file header, or null if not an allowed image. */
export function detectImageType(buf) {
  if (!buf || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  // WebP: "RIFF" .... "WEBP"
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

const multerInstance = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 20 },
});

/**
 * Accepts one optional image in the given multipart field, validates it and sets
 * `req.image = { buffer, ext }` (or leaves it undefined if no file was sent).
 */
export const singleImage = (field) => (req, res, next) => {
  multerInstance.single(field)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new HttpError(413, `Image is too large. Maximum size is ${env.MAX_UPLOAD_MB} MB.`,
          { errors: { [field]: `Maximum size is ${env.MAX_UPLOAD_MB} MB.` } }));
      }
      if (err instanceof multer.MulterError) {
        return next(new HttpError(400, `Upload error: ${err.message}`));
      }
      return next(err);
    }

    if (req.file) {
      const ext = detectImageType(req.file.buffer);
      if (!ext) {
        return next(new HttpError(415, `Unsupported image format. Please upload a ${ALLOWED_IMAGE_TYPES} file.`,
          { errors: { [field]: `Please upload a ${ALLOWED_IMAGE_TYPES} file.` } }));
      }
      req.image = { buffer: req.file.buffer, ext };
    }
    next();
  });
};
