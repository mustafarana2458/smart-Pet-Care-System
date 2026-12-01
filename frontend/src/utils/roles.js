/**
 * Role helpers for the browser (report NFR-11). They only decide what to SHOW; the server
 * checks the role again on every /api/admin request (backend/src/middleware/requireRole.js).
 */
export const isAdmin = (user) => user?.role === 'admin'

/**
 * Where the admin route guard sends a visitor:
 *   'wait'      the session check is still running
 *   'signin'    not signed in
 *   'dashboard' signed in without the admin role ("unauthorized access attempt", FR-12)
 *   null        allowed
 */
export function adminRouteDecision({ status, user }) {
  if (status === 'loading') return 'wait'
  if (!user) return 'signin'
  if (!isAdmin(user)) return 'dashboard'
  return null
}
