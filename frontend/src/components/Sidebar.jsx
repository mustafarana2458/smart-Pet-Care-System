/**
 * Main navigation. Always visible on large screens; a slide-in drawer below 1024 px.
 * The "Admin Panel" link appears only for admin accounts (the server checks the role too).
 */
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, PawPrint, Camera, BookOpen, Dna,
  UtensilsCrossed, MapPin, LogOut, X, Settings, ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { isAdmin } from '../utils/roles'

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/pets',      icon: PawPrint,        label: 'Pet Profile' },
  { to: '/detect',    icon: Camera,          label: 'Breed Detection' },
  { to: '/breeds',    icon: Dna,             label: 'Breed Health' },
  { to: '/diet',      icon: UtensilsCrossed, label: 'Diet Plan' },
  { to: '/health',    icon: BookOpen,        label: 'Health Guide' },
  { to: '/vets',      icon: MapPin,          label: 'Vet Locator' },
]

export default function Sidebar({ open = false, onClose = () => {} }) {
  const { logout, user } = useAuth()
  const navigate = useNavigate()

  const signOut = async () => {
    await logout()
    navigate('/signin', { replace: true })
  }

  return (
    <aside
      aria-label="Main navigation"
      className={`no-print w-64 lg:w-60 bg-chrome border-r border-border flex flex-col shrink-0 h-screen overflow-y-auto
                  fixed inset-y-0 left-0 z-40 transition-transform duration-200
                  ${open ? 'translate-x-0 shadow-lg' : '-translate-x-full'}
                  lg:sticky lg:top-0 lg:translate-x-0 lg:shadow-none`}>
      {/* Brand */}
      <div className="px-5 py-5 border-b border-border flex items-center gap-3">
        <div className="w-10 h-10 bg-dark rounded-xl flex items-center justify-center text-xl shrink-0">🐾</div>
        <div className="flex-1">
          <p className="font-display font-bold text-sm text-text-main leading-tight">Smart Pet Care System</p>
          <p className="text-[10px] text-text-muted">Pet health made simple</p>
        </div>
        <button onClick={onClose} aria-label="Close menu" className="lg:hidden p-1.5 rounded-lg text-text-muted hover:bg-cream-light">
          <X size={18} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-border space-y-0.5">
        {isAdmin(user) && (
          <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <ShieldCheck size={17} />
            <span>Admin Panel</span>
          </NavLink>
        )}
        <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Settings size={17} />
          <span>Settings</span>
        </NavLink>
        <button type="button" onClick={signOut}
          className="nav-item w-full text-red-600 hover:text-red-700 hover:bg-red-50">
          <LogOut size={17} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
