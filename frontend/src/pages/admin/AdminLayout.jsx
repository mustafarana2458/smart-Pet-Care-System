/**
 * Admin Panel frame (report §5.3 "Administration Module"): title and tabs for the five
 * admin areas. Only reached through <AdminRoute> (admins only); the API checks the role too.
 * The tab row scrolls sideways on phones.
 */
import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, Users, Dna, BookOpen, UtensilsCrossed } from 'lucide-react'

const TABS = [
  { to: '/admin', end: true, icon: BarChart3, label: 'Overview' },
  { to: '/admin/users', icon: Users, label: 'Users' },
  { to: '/admin/breeds', icon: Dna, label: 'Breeds' },
  { to: '/admin/health', icon: BookOpen, label: 'Health Guide' },
  { to: '/admin/diet-rules', icon: UtensilsCrossed, label: 'Diet Rules' },
]

export default function AdminLayout() {
  return (
    <div className="p-4 sm:p-7">
      <div className="mb-4">
        <h1 className="font-display text-2xl font-bold text-text-main">Admin Panel</h1>
        <p className="text-sm text-text-muted mt-0.5">Manage users, breed information, health guidance and diet rules.</p>
      </div>
      <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto -mx-1 px-1 pb-1 mb-5">
        {TABS.map(({ to, end, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `flex items-center gap-2 shrink-0 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors
              ${isActive ? 'bg-dark text-cream border-dark' : 'bg-parchment text-text-soft border-border hover:border-sage hover:text-text-main'}`}>
            <Icon size={15} /> {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
