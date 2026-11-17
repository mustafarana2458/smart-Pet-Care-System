/**
 * Route guards:
 *  - ProtectedRoute: only for signed-in users (otherwise → /signin, remembering where they wanted to go)
 *  - PublicOnlyRoute: sign-in / sign-up pages, signed-in users are sent to the dashboard
 *  - RoleRoute: prepared for the admin panel (pending client confirmation)
 * The server enforces the same rules; these guards only improve the user experience.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function FullPageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F0E8D0]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-mid border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-text-muted font-body">Loading…</p>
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
  if (status === 'loading') return <FullPageLoader />
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export function RoleRoute({ roles }) {
  const { user } = useAuth()
  if (!user || !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
