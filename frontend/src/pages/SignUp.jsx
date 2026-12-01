/**
 * Create-account page (/signup). Same rules as the backend so mistakes show instantly;
 * the backend still validates everything again.
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Phone, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { AuthCard, Field, FormAlert, SubmitButton } from '../components/auth/AuthLayout'
import usePageTitle from '../hooks/usePageTitle'
import { PASSWORD_RULES, passwordProblems } from '../utils/passwordRules'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/

/** Mirrors the server rules (backend/src/validators/auth.schemas.js) for instant feedback. */
function validate(f) {
  const e = {}
  const name = f.name.trim()
  if (name.length < 2) e.name = 'Name must be at least 2 characters.'
  else if (name.length > 80) e.name = 'Name must be at most 80 characters.'

  if (!f.email.trim()) e.email = 'Email is required.'
  else if (!EMAIL_RE.test(f.email.trim())) e.email = 'Please enter a valid email address.'

  if (f.phone.trim() && !PHONE_RE.test(f.phone.trim()))
    e.phone = 'Please enter a valid phone number (digits, spaces, + or -).'

  // Password policy (SRS FR-1.6): show the first rule that is not met
  const problems = passwordProblems(f.password)
  if (problems.length) e.password = problems[0]

  if (f.confirm !== f.password) e.confirm = 'Passwords do not match.'
  if (!f.agree) e.agree = 'Please accept the terms to continue.'
  return e
}

/** Live checklist of the password rules under the password field. */
function PasswordChecklist({ password }) {
  return (
    <ul id="password-rules" className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 -mt-2 text-xs" aria-label="Password rules">
      {PASSWORD_RULES.map((r) => {
        const ok = password !== '' && r.test(password)
        return (
          <li key={r.id} className={`flex items-start gap-1.5 ${ok ? 'text-green-700' : 'text-text-muted'}`}>
            <span aria-hidden="true" className="font-bold w-3 shrink-0">{ok ? '✓' : '•'}</span>
            <span>{r.label}<span className="sr-only">{ok ? ' (done)' : ' (not yet)'}</span></span>
          </li>
        )
      })}
    </ul>
  )
}

export default function SignUp() {
  usePageTitle('Create account')
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', agree: false })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [connecting, setConnecting] = useState(false) // API still starting: retrying quietly

  const handle = (e) => {
    const { name, type, checked, value } = e.target
    setForm((p) => ({ ...p, [name]: type === 'checkbox' ? checked : value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    // Read what is actually in the boxes (browser autofill can fill them without telling React)
    const data = new FormData(e.currentTarget)
    const text = (k) => String(data.get(k) ?? '')
    const current = { name: text('name'), email: text('email'), phone: text('phone'), password: text('password'), confirm: text('confirm'), agree: data.get('agree') === 'on' }
    setForm(current)
    const v = validate(current)
    setErrors(v)
    if (Object.keys(v).length) return

    setLoading(true)
    setConnecting(false)
    try {
      await register({
        name: current.name.trim(),
        email: current.email.trim(),
        phone: current.phone.trim(),
        password: current.password,
      }, { onRetry: () => setConnecting(true) })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Create Account" subtitle="Join us to start caring for your pets">
      <FormAlert message={formError} />
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full Name" name="name" icon={User} autoComplete="name"
          value={form.name} onChange={handle} error={errors.name} placeholder="Enter your full name" />
        <Field label="Email Address" name="email" type="email" icon={Mail} autoComplete="email"
          value={form.email} onChange={handle} error={errors.email} placeholder="Enter your email" />
        <Field label="Phone Number" name="phone" type="tel" icon={Phone} autoComplete="tel" optional
          value={form.phone} onChange={handle} error={errors.phone} placeholder="+92 300 1234567" />
        <Field label="Password" name="password" type="password" icon={Lock} autoComplete="new-password"
          value={form.password} onChange={handle} error={errors.password}
          placeholder="Create a strong password" aria-describedby="password-rules" />
        <PasswordChecklist password={form.password} />
        <Field label="Confirm Password" name="confirm" type="password" icon={Lock} autoComplete="new-password"
          value={form.confirm} onChange={handle} error={errors.confirm} placeholder="Re-enter your password" />

        {/* Terms */}
        <div>
          <label className="flex items-start gap-2 cursor-pointer mt-1">
            <input type="checkbox" name="agree" checked={form.agree} onChange={handle}
              className="mt-0.5 accent-dark" />
            <span className="text-xs text-text-soft leading-relaxed">
              I agree to the Terms of Service and Privacy Policy
            </span>
          </label>
          {errors.agree && <p className="text-xs text-red-600 mt-1">{errors.agree}</p>}
        </div>

        <SubmitButton loading={loading} loadingText={connecting ? 'Connecting to the server…' : 'Creating account…'}>Create Account →</SubmitButton>
      </form>

      <p className="text-center text-sm text-text-muted mt-6">
        Already have an account?{' '}
        <Link to="/signin" className="text-mid font-semibold">Sign In</Link>
      </p>
    </AuthCard>
  )
}
