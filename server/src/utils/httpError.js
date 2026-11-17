/**
 * Error type carrying an HTTP status code. Throw it from controllers/middleware;
 * the central error handler turns it into a JSON response.
 */
export class HttpError extends Error {
  /**
   * @param {number} status  HTTP status code
   * @param {string} message Message safe to show to the user
   * @param {object} [details] Optional extra info (e.g. field errors)
   */
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Wrap an async route handler so rejected promises reach the error handler. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
