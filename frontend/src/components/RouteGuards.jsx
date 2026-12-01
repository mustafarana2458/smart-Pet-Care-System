/**
 * Route guards:
 *  - ProtectedRoute: only for signed-in users (otherwise → /signin, remembering where they wanted to go)
 *  - PublicOnlyRoute: sign-in / sign-up pages, signed-in users are sent to the dashboard
 *  - AdminRoute: Admin Panel pages, only for accounts with the admin role (others → dashboard)
 * The server enforces the same rules; these guards only improve the user experience.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { adminRouteDecision } from '../utils/roles'

function FullPageLoader() {
  const { connecting } = useAuth()
  return (
    <div className="min-h-screen flex items-center justify-center bg-page">
      <div className="flex flex-col items-center gap-3 px-6 text-center" role="status">
        <div className="w-10 h-10 border-4 border-mid border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-text-muted font-body">{connecting ? 'Connecting to the server…' : 'Loading…'}</p>
        {connecting && <p className="text-xs text-text-muted font-body max-w-xs">The app is still starting. This page continues by itself in a moment.</p>}
      </div>
    </div>
  )
}

export function ProtectedRoute() {
  const { status, isAuthenticated } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  if (!isAuthenticated) return <Navigate to="/signin" replace state={{ from: location }} />
  return <Outlet />
}

export function PublicOnlyRoute() {
  const { status, isAuthenticated } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullPageLoader />
  // Same destination as the sign-in page uses: the page the user originally asked for
  const from = location.state?.from
  if (isAuthenticated) return <Navigate to={from?.pathname ? `${from.pathname}${from.search || ''}` : '/dashboard'} replace />
  return <Outlet />
}

export function AdminRoute() {
  const { status, user } = useAuth()
  const location = useLocation()
  const decision = adminRouteDecision({ status, user })
  if (decision === 'wait') return <FullPageLoader />
  if (decision === 'signin') return <Navigate to="/signin" replace state={{ from: location }} />
  if (decision === 'dashboard') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
