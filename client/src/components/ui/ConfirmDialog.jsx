/**
 * Modal confirmation dialog (used e.g. before deleting a pet).
 * Closes on Escape or backdrop click unless an action is in progress.
 */
import { useEffect } from 'react'
import { Spinner } from './States'

export default function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', danger = false, loading = false, onConfirm, onCancel,
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape' && !loading) onCancel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      onClick={() => !loading && onCancel()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
        className="bg-parchment rounded-2xl border border-border shadow-lg w-full max-w-sm p-6"
        onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-title" className="font-display text-lg font-bold text-text-main mb-2">{title}</h2>
        <p className="text-sm text-text-soft mb-6">{message}</p>
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={loading} className="flex-1 btn-outline">Cancel</button>
          <button onClick={onConfirm} disabled={loading}
            className={`flex-1 flex items-center justify-center gap-2 text-sm font-semibold py-2.5 rounded-xl
                        transition-colors disabled:opacity-70
                        ${danger ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-dark text-cream hover:bg-mid'}`}>
            {loading && <Spinner size="sm" className="border-white border-t-transparent" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
