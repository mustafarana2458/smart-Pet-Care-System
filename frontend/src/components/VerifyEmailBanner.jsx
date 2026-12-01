/**
 * Reminder shown at the top of every signed-in page until the email address is confirmed
 * ("soft" verification: nothing is blocked). Hidden when the server has no email settings,
 * because no link could be sent. "Resend link" emails a fresh 24-hour link; the server allows
 * one per minute. The × hides the reminder until the browser tab is closed.
 */
import { useState } from 'react'
import { MailWarning, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../api/auth'

const DISMISS_KEY = 'spc-verify-banner-hidden'

function readDismissed() {
  try { return sessionStorage.getItem(DISMISS_KEY) === '1' } catch { return false }
}

export default function VerifyEmailBanner() {
  const { user, features, refreshUser } = useAuth()
  const [hidden, setHidden] = useState(readDismissed)
  const [send, setSend] = useState({ state: 'idle', message: '' }) // idle | sending | sent | error

  if (!user || user.emailVerified || !features.email || hidden) return null

  const resend = async () => {
    setSend({ state: 'sending', message: '' })
    try {
      const r = await authApi.resendVerification()
      if (r.alreadyVerified) { await refreshUser(); return }
      setSend({ state: 'sent', message: r.message })
    } catch (err) {
      setSend({ state: 'error', message: err.message })
    }
  }

  const dismiss = () => {
    setHidden(true)
    try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* private mode: hide for this page only */ }
  }

  return (
    <div className="no-print bg-cream-light border-b border-border px-4 sm:px-7 py-2.5 flex items-start sm:items-center gap-3 text-sm" role="region" aria-label="Email confirmation">
      <MailWarning size={18} className="text-mid shrink-0 mt-0.5 sm:mt-0" />
      <div className="flex-1 min-w-0 text-text-soft">
        <span className="text-text-main font-semibold">Please confirm your email address.</span>{' '}
        <span>We sent a link to <span className="break-all">{user.email}</span>.</span>{' '}
        {send.message && (
          <span role="status" className={send.state === 'error' ? 'text-red-700' : 'text-green-700'}>{send.message}</span>
        )}
      </div>
      <button onClick={resend} disabled={send.state === 'sending'}
        className="shrink-0 text-mid font-semibold hover:underline disabled:opacity-60 whitespace-nowrap">
        {send.state === 'sending' ? 'Sending…' : 'Resend link'}
      </button>
      <button onClick={dismiss} aria-label="Hide this reminder" className="shrink-0 p-1 rounded-lg text-text-muted hover:bg-cream">
        <X size={16} />
      </button>
    </div>
  )
}
