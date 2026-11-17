import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, PawPrint, Camera, BookOpen,
  UtensilsCrossed, MapPin, LogOut
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/pets',      icon: PawPrint,        label: 'Pet Profile'      },
  { to: '/detect',    icon: Camera,          label: 'Breed Detection'  },
  { to: '/diet',      icon: UtensilsCrossed, label: 'Diet Plan'        },
  { to: '/health',    icon: BookOpen,        label: 'Health Guide'     },
  { to: '/vets',      icon: MapPin,          label: 'Vet Locator'      },
]

export default function Sidebar() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const signOut = async () => {
    await logout()
    navigate('/signin', { replace: true })
  }

  return (
    <aside className="no-print w-60 bg-parchment border-r border-border flex flex-col shrink-0
                      sticky top-0 h-screen overflow-y-auto">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-border flex items-center gap-3">
        <div className="w-10 h-10 bg-dark rounded-xl flex items-center justify-center
                        text-xl shrink-0">🐾</div>
        <div>
          <p className="font-display font-bold text-sm text-text-main leading-tight">Pet Care</p>
          <p className="text-[10px] text-text-muted">Smart System</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-3 border-t border-border">
        <button type="button" onClick={signOut}
          className="nav-item w-full text-red-600 hover:text-red-700 hover:bg-red-50">
          <LogOut size={17} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
