/**
 * Top bar: menu button (small screens), page title area and the signed-in user.
 */
import { Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth()
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || '?'

  return (
    <header className="no-print h-14 sm:h-16 bg-chrome border-b border-border px-3 sm:px-7 flex items-center
                       justify-between sticky top-0 z-20 shrink-0">
      <div className="flex items-center gap-2">
        <button onClick={onMenuClick} aria-label="Open menu"
          className="lg:hidden p-2 -ml-1 rounded-lg text-text-soft hover:bg-cream-light">
          <Menu size={22} />
        </button>
        <span className="lg:hidden font-display font-bold text-text-main">🐾 Smart Pet Care System</span>
      </div>

      <div className="flex items-center gap-3 min-w-0">
        <div className="text-right hidden sm:block min-w-0">
          <p className="text-sm font-semibold text-text-main leading-tight truncate">{user?.name}</p>
          <p className="text-[11px] text-text-muted truncate">{user?.email}</p>
        </div>
        <div title={user?.name}
          className="w-9 h-9 bg-dark rounded-full flex items-center justify-center text-cream text-sm font-bold shrink-0">
          {initial}
        </div>
      </div>
    </header>
  )
}
