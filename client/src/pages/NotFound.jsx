/**
 * Shown for any unknown address.
 */
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import usePageTitle from '../hooks/usePageTitle'

export default function NotFound() {
  usePageTitle('Page not found')
  const { isAuthenticated } = useAuth()
  return (
    <div className="min-h-screen bg-[#F0E8D0] flex items-center justify-center p-4 font-body">
      <div className="bg-parchment rounded-2xl border border-border shadow-lg p-8 sm:p-10 w-full max-w-md text-center">
        <div className="text-5xl mb-3">🐾</div>
        <h1 className="font-display text-2xl font-bold text-text-main">Page not found</h1>
        <p className="text-sm text-text-muted mt-2 mb-6">The page you are looking for does not exist or has moved.</p>
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="inline-block bg-dark text-cream text-sm font-semibold px-6 py-3 rounded-xl hover:bg-mid">
          {isAuthenticated ? 'Back to dashboard' : 'Back to home'}
        </Link>
      </div>
    </div>
  )
}
