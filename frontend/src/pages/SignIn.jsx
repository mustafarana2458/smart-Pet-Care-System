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

  const handle = (e) => {
    const { name, value } = e.target
    setForm((p) => ({ ...p, [name]: value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const v = validate(form)
    setErrors(v)
    if (Object.keys(v).length) return

    setLoading(true)
    try {
      await login({ email: form.email.trim(), password: form.password })
      // Return to the page the user originally requested, if any
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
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
        <SubmitButton loading={loading} loadingText="Signing in…">Sign In →</SubmitButton>
      </form>

      <p className="text-center text-sm text-text-muted mt-6">
        Don't have an account?{' '}
        <Link to="/signup" className="text-mid font-semibold">Create Account</Link>
      </p>
    </AuthCard>
  )
}
