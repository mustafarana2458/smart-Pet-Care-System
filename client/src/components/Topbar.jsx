import { useAuth } from '../context/AuthContext'

/**
 * Top bar. The non-functional search box and notification bell from the mock-up were
 * removed; they will come back only if/when they are backed by real features.
 */
export default function Topbar() {
  const { user } = useAuth()
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || '?'

  return (
    <header className="no-print h-16 bg-parchment border-b border-border px-7 flex items-center
                       justify-end sticky top-0 z-10 shrink-0">
      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-semibold text-text-main leading-tight">{user?.name}</p>
          <p className="text-[11px] text-text-muted">{user?.email}</p>
        </div>
        <div title={user?.name}
          className="w-9 h-9 bg-dark rounded-full flex items-center justify-center
                     text-cream text-sm font-bold">
          {initial}
        </div>
      </div>
    </header>
  )
}
