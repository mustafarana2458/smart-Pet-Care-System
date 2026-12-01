/**
 * Sign-in page (/signin). Checks the form in the browser, then signs in through AuthContext;
 * after success it returns the user to the page they originally asked for.
 */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { AuthCard, Field, FormAlert, SubmitButton } from '../components/auth/AuthLayout'
import usePageTitle from '../hooks/usePageTitle'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Client-side checks for instant feedback; the server validates again. */
function validate({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Email is required.'
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Please enter a valid email address.'
  if (!password) errors.password = 'Password is required.'
  return errors
}

export default function SignIn() {
  usePageTitle('Sign in')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [connecting, setConnecting] = useState(false) // API still starting: retrying quietly

  const handle = (e) => {
    const { name, value } = e.target
    setForm((p) => ({ ...p, [name]: value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    // Read what is actually in the boxes: browser autofill and password managers can fill
    // them without telling React, and the first click would then send empty values.
    const data = new FormData(e.currentTarget)
    const current = { email: String(data.get('email') ?? ''), password: String(data.get('password') ?? '') }
    setForm(current)
    const v = validate(current)
    setErrors(v)
    if (Object.keys(v).length) return

    setLoading(true)
    setConnecting(false)
    try {
      await login({ email: current.email.trim(), password: current.password }, { onRetry: () => setConnecting(true) })
      // Return to the page the user originally requested, if any
      const from = location.state?.from
      navigate(from?.pathname ? `${from.pathname}${from.search || ''}` : '/dashboard', { replace: true })
    } catch (err) {
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Welcome Back" subtitle="Sign in to manage your pet's care">
      <FormAlert message={formError} />
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email Address" name="email" type="email" icon={Mail} autoComplete="email"
          value={form.email} onChange={handle} error={errors.email} placeholder="Enter your email" />
        <Field label="Password" name="password" type="password" icon={Lock} autoComplete="current-password"
          value={form.password} onChange={handle} error={errors.password} placeholder="Enter your password" />
        <SubmitButton loading={loading} loadingText={connecting ? 'Connecting to the server…' : 'Signing in…'}>Sign In →</SubmitButton>
      </form>

      <p className="text-center text-sm text-text-muted mt-6">
        Don't have an account?{' '}
        <Link to="/signup" className="text-mid font-semibold">Create Account</Link>
      </p>
    </AuthCard>
  )
}
