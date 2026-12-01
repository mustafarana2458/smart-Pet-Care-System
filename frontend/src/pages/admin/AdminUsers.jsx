/**
 * Admin → Users ("manage users", report §1.3; "User Records", DFD Level 1).
 * Search by name, email or phone, view an account (pets and activity) and delete it.
 * Deleting removes the account with its pets, photos, AI detections and diet plans.
 * Admin accounts cannot be deleted here (the server refuses as well).
 */
import { useCallback, useEffect, useState } from 'react'
import { Search, X, Trash2, Eye, ChevronLeft, ChevronRight, ShieldCheck, MailCheck } from 'lucide-react'
import { adminApi } from '../../api/admin'
import { useAuth } from '../../context/AuthContext'
import { LoadingState, ErrorState, EmptyState, Spinner } from '../../components/ui/States'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Notice } from '../../components/admin/AdminForm'
import usePageTitle from '../../hooks/usePageTitle'

const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function RoleBadge({ user }) {
  if (user.role === 'admin') return <span className="tag bg-dark text-cream !px-2 !py-0.5 gap-1"><ShieldCheck size={11} /> Admin</span>
  return null
}

/** Details of one account in a dialog. */
function UserDialog({ id, onClose, onDelete, canDelete }) {
  const [state, setState] = useState({ status: 'loading' })
  useEffect(() => {
    let cancelled = false
    adminApi.user(id)
      .then((data) => { if (!cancelled) setState({ status: 'ready', ...data }) })
      .catch((err) => { if (!cancelled) setState({ status: 'error', message: err.message }) })
    return () => { cancelled = true }
  }, [id])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="user-dialog-title" onClick={(e) => e.stopPropagation()}
        className="bg-parchment w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-border shadow-lg p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start gap-3 mb-4">
          <h2 id="user-dialog-title" className="font-display text-lg font-bold text-text-main flex-1">Account details</h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg text-text-muted hover:bg-cream-light"><X size={18} /></button>
        </div>
        {state.status === 'loading' && <div className="flex justify-center py-8"><Spinner /></div>}
        {state.status === 'error' && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
        {state.status === 'ready' && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-[7rem_1fr] gap-y-1.5">
              <dt className="text-text-muted">Name</dt><dd className="text-text-main font-semibold flex items-center gap-2 flex-wrap">{state.user.name} <RoleBadge user={state.user} /></dd>
              <dt className="text-text-muted">Email</dt><dd className="text-text-main break-all">{state.user.email}{state.user.emailVerified && <span className="text-green-700 text-xs"> · confirmed</span>}</dd>
              <dt className="text-text-muted">Phone</dt><dd className="text-text-main">{state.user.phone || '—'}</dd>
              <dt className="text-text-muted">Joined</dt><dd className="text-text-main">{fmtDate(state.user.createdAt)}</dd>
              <dt className="text-text-muted">Activity</dt><dd className="text-text-main">{state.activity.detections} AI detections · {state.activity.dietPlans} diet plans</dd>
            </dl>
            <div>
              <p className="font-semibold text-text-main mb-1.5">Pets ({state.pets.length})</p>
              {state.pets.length === 0 ? <p className="text-text-muted">No pets yet.</p> : (
                <ul className="space-y-1">
                  {state.pets.map((p) => (
                    <li key={p.id} className="bg-cream-light rounded-lg px-3 py-1.5">
                      <span className="font-semibold text-text-main">{p.name}</span>
                      <span className="text-text-muted"> · {p.type}{p.breed ? ` · ${p.breed}` : ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {canDelete(state.user) && (
              <button onClick={() => onDelete(state.user)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg px-3 py-2 hover:bg-red-50">
                <Trash2 size={15} /> Delete this account
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminUsers() {
  usePageTitle('Users · Admin')
  const { user: me } = useAuth()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [state, setState] = useState({ status: 'loading' })
  const [viewId, setViewId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(query.trim()); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [query])

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: s.data ? 'refreshing' : 'loading' }))
    try {
      setState({ status: 'ready', data: await adminApi.users({ q: debounced, page }) })
    } catch (err) {
      setState({ status: 'error', message: err.message })
    }
  }, [debounced, page])
  useEffect(() => { load() }, [load])

  const canDelete = (u) => u.role !== 'admin' && u.id !== me?.id

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      const r = await adminApi.deleteUser(deleteTarget.id)
      setNotice({ type: 'ok', text: r.message })
      setDeleteTarget(null)
      setViewId(null)
      load()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const data = state.data
  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search size={15} className="abs-icon" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email or phone"
          aria-label="Search users" className="auth-input !pr-9" />
        {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted"><X size={14} /></button>}
      </div>

      <Notice notice={notice} onDone={() => setNotice(null)} />

      {state.status === 'loading' && <LoadingState label="Loading users…" />}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={load} />}
      {data && state.status !== 'error' && (
        data.users.length === 0 ? (
          <EmptyState emoji="🔍" title="No users found" description={debounced ? `Nothing matches "${debounced}".` : 'No accounts yet.'} />
        ) : (
          <div className={`card !p-0 overflow-hidden ${state.status === 'refreshing' ? 'opacity-60' : ''}`}>
            <p className="px-4 py-2.5 text-xs text-text-muted border-b border-border">{data.total} account{data.total === 1 ? '' : 's'}{debounced ? ` matching "${debounced}"` : ''}</p>
            <ul className="divide-y divide-border">
              {data.users.map((u) => (
                <li key={u.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-text-main text-sm flex items-center gap-2 flex-wrap">{u.name} <RoleBadge user={u} />
                      {u.emailVerified && <MailCheck size={13} className="text-green-700" aria-label="Email confirmed" />}
                    </p>
                    <p className="text-xs text-text-muted break-all">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                  </div>
                  <p className="text-xs text-text-muted sm:w-40">{u.pets} pet{u.pets === 1 ? '' : 's'} · joined {fmtDate(u.createdAt)}</p>
                  <div className="flex gap-1.5">
                    <button onClick={() => setViewId(u.id)} className="btn-outline !px-3 inline-flex items-center gap-1.5"><Eye size={14} /> View</button>
                    {canDelete(u) && (
                      <button onClick={() => setDeleteTarget(u)} aria-label={`Delete ${u.name}`}
                        className="p-2 rounded-lg border border-border text-text-muted hover:text-red-600 hover:border-red-200 hover:bg-red-50"><Trash2 size={15} /></button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {data.pages > 1 && (
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-border text-sm">
                <button onClick={() => setPage((p) => p - 1)} disabled={page <= 1} className="btn-outline !px-3 inline-flex items-center gap-1 disabled:opacity-50"><ChevronLeft size={14} /> Previous</button>
                <span className="text-xs text-text-muted">Page {data.page} of {data.pages}</span>
                <button onClick={() => setPage((p) => p + 1)} disabled={page >= data.pages} className="btn-outline !px-3 inline-flex items-center gap-1 disabled:opacity-50">Next <ChevronRight size={14} /></button>
              </div>
            )}
          </div>
        )
      )}

      {viewId && <UserDialog id={viewId} onClose={() => setViewId(null)} onDelete={setDeleteTarget} canDelete={canDelete} />}
      <ConfirmDialog open={!!deleteTarget} danger loading={deleting} confirmLabel="Delete account"
        title={`Delete ${deleteTarget?.name}'s account?`}
        message="The account, its pets and photos, AI detections and diet plans are deleted permanently. This cannot be undone."
        onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
