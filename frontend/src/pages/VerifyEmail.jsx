/**
 * Email confirmation page (/verify-email?token=...), opened from the link in the verification
 * email. Works whether or not the user is signed in on this browser (the link may be opened
 * on a phone). A link works once, for 24 hours; an expired link explains how to get a new one.
 */
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, AlertTriangle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../api/auth'
import { AuthCard } from '../components/auth/AuthLayout'
import { Spinner } from '../components/ui/States'
import usePageTitle from '../hooks/usePageTitle'

// One request per token, even when React (StrictMode, development) runs the effect twice:
// the second call would otherwise find the token already used.
const requests = new Map()
const verifyOnce = (token) => {
  if (!requests.has(token)) requests.set(token, authApi.verifyEmail(token))
  return requests.get(token)
}

export default function VerifyEmail() {
  usePageTitle('Confirm email')
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { isAuthenticated, refreshUser, status: authStatus } = useAuth()
  const [state, setState] = useState({ status: 'working' })

  useEffect(() => {
    if (!token) { setState({ status: 'error', code: 'LINK_INVALID', message: 'This link is missing its code. Please open the link from the email again.' }); return }
    let cancelled = false
    verifyOnce(token)
      .then((r) => { if (!cancelled) setState({ status: 'done', email: r.email }) })
      .catch((err) => { if (!cancelled) setState({ status: 'error', code: err.code, httpStatus: err.status, message: err.message }) })
    return () => { cancelled = true }
  }, [token])

  // Update the banner in the signed-in app once confirmed
  useEffect(() => { if (state.status === 'done' && isAuthenticated) refreshUser() }, [state.status, isAuthenticated, refreshUser])

  const next = authStatus === 'ready' && isAuthenticated
    ? <Link to="/dashboard" className="btn-primary inline-flex justify-center w-full">Go to my dashboard →</Link>
    : <Link to="/signin" className="btn-primary inline-flex justify-center w-full">Sign in →</Link>

  if (state.status === 'working') {
    return (
      <AuthCard title="Confirming your email" subtitle="One moment please…">
        <div className="flex justify-center py-6"><Spinner /></div>
      </AuthCard>
    )
  }

  if (state.status === 'done') {
    return (
      <AuthCard title="Email confirmed" subtitle="Thank you, your email address is confirmed.">
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 mb-6">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
          <span><strong>{state.email}</strong> is now confirmed for your Smart Pet Care System account.</span>
        </div>
        {next}
      </AuthCard>
    )
  }

  const expired = state.httpStatus === 410
  return (
    <AuthCard title={expired ? 'This link has expired' : 'This link cannot be used'}
      subtitle={expired ? 'Confirmation links work for 24 hours.' : 'It may have been used already.'}>
      <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 mb-6">
        <AlertTriangle size={18} className="shrink-0 mt-0.5" />
        <span>
          {expired
            ? 'Sign in and choose "Resend link" on the reminder at the top of the page to get a new link.'
            : 'If you already confirmed your email, you are all set. Otherwise sign in and choose "Resend link" on the reminder at the top of the page.'}
        </span>
      </div>
      {next}
    </AuthCard>
  )
}
