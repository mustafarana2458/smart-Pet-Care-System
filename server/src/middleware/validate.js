/**
 * Validates `req.body` against a Zod schema.
 * On failure responds 400 with per-field messages: { message, errors: { field: "msg" } }.
 * On success replaces req.body with the parsed (trimmed/normalised) data.
 */
import { HttpError } from '../utils/httpError.js';

export const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const field = issue.path.join('.') || 'form';
      if (!errors[field]) errors[field] = issue.message; // keep the first message per field
    }
    return next(new HttpError(400, 'Please correct the highlighted fields.', { errors }));
  }
  req.body = result.data;
  next();
};
