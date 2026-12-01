/**
 * Signed-in layout: sidebar + top bar + page.
 * On screens below 1024 px the sidebar becomes a slide-in drawer opened from the
 * hamburger button; it closes on navigation, Escape or a tap on the backdrop.
 */
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import VerifyEmailBanner from './VerifyEmailBanner'
import ErrorBoundary from './ui/ErrorBoundary'
import { ErrorState } from './ui/States'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  // Close the drawer whenever the page changes
  useEffect(() => { setMenuOpen(false) }, [location.pathname])

  // Escape closes it; the page behind must not scroll while it is open
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [menuOpen])

  return (
    <div className="flex min-h-screen bg-page">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden no-print" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        <VerifyEmailBanner />
        <main className="flex-1 min-w-0">
          {/* A crash in one page shows an error card instead of a blank screen */}
          <ErrorBoundary key={location.pathname} fallback={
            <div className="p-4 sm:p-7"><ErrorState message="This page failed to load. Please refresh, or go back to the dashboard." onRetry={() => window.location.reload()} /></div>
          }>
            <div className="page-enter">
              <Outlet />
            </div>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
