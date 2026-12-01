/**
 * Shared building blocks for the Sign In / Sign Up pages (same look as the original design).
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'

export function AuthCard({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-cream-light via-cream to-cream-dark
                    flex items-center justify-center p-4 font-body">
      <div className="bg-parchment rounded-2xl border border-border shadow-lg p-6 sm:p-10 w-full max-w-md">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 mb-7 w-fit">
          <div className="w-11 h-11 bg-dark rounded-xl flex items-center justify-center text-xl">🐾</div>
          <div>
            <p className="font-display font-bold text-base text-text-main">Smart Pet Care System</p>
            <p className="text-[10px] text-text-muted">AI-Powered Pet Management</p>
          </div>
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-main mb-1">{title}</h1>
        <p className="text-sm text-text-muted mb-7">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}

/** Red banner for form-level errors (wrong password, server down, ...). */
export function FormAlert({ message }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50
                                 px-3 py-2.5 text-sm text-red-700 mb-4">
      <AlertCircle size={16} className="shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  )
}

/**
 * Labelled input with a leading icon and an inline error message.
 * `type="password"` automatically gets a show/hide toggle.
 */
export function Field({ label, name, icon: Icon, error, type = 'text', optional, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const id = `field-${name}`
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-text-main mb-1.5">
        {label}{optional && <span className="font-normal text-text-muted"> (optional)</span>}
      </label>
      <div className="relative">
        {Icon && <Icon size={15} className="abs-icon" />}
        <input
          id={id}
          name={name}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`auth-input ${isPassword ? 'pr-10' : ''} ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
          {...inputProps}
        />
        {isPassword && (
          <button type="button" onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main">
            {visible ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
      {error && <p id={`${id}-error`} className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}

export function SubmitButton({ loading, children, loadingText }) {
  return (
    <button type="submit" disabled={loading}
      className="btn-primary flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-wait">
      {loading && <span className="w-4 h-4 border-2 border-cream border-t-transparent rounded-full animate-spin" />}
      {loading ? loadingText : children}
    </button>
  )
}
