/**
 * Role check (report NFR-11: admin functions only for authorized administrators).
 * Use after requireAuth, e.g.  router.use(requireAuth, requireRole('admin'))
 *   not signed in  → 401 (from requireAuth)
 *   wrong role     → 403
 */
import { HttpError } from '../utils/httpError.js';

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new HttpError(403, 'You do not have permission to open this page.'));
  }
  next();
};
