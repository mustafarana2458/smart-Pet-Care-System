/**
 * Reusable loading / error / empty states so every data-driven page behaves consistently.
 */
import { AlertTriangle, RefreshCw } from 'lucide-react'

export function Spinner({ size = 'md', className = '' }) {
  const s = size === 'sm' ? 'w-4 h-4 border-2' : 'w-10 h-10 border-4'
  return <span className={`inline-block ${s} border-mid border-t-transparent rounded-full animate-spin ${className}`} />
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 py-16 text-center">
      <Spinner />
      <p className="text-sm text-text-muted">{label}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="card flex flex-col items-center justify-center gap-3 py-12 text-center">
      <AlertTriangle size={28} className="text-red-500" />
      <p className="font-semibold text-text-main">Something went wrong</p>
      <p className="text-sm text-text-muted max-w-sm">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline flex items-center gap-2 mt-1">
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ emoji = '🐾', title, description, action }) {
  return (
    <div className="card flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="text-5xl mb-3">{emoji}</div>
      <p className="font-display text-lg font-bold text-text-main">{title}</p>
      {description && <p className="text-sm text-text-muted mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
