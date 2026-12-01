/**
 * Admin → Health Guide (report FR-14 "Manage Health Guidance"): search the health topics,
 * open one to edit it, or remove an outdated one ("Admin removes outdated guidance").
 * Breed pages stop linking to a removed topic automatically.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, X, Pencil, Trash2 } from 'lucide-react'
import { adminApi } from '../../api/admin'
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Notice } from '../../components/admin/AdminForm'
import { CATEGORIES, CATEGORY_BY_ID, SEVERITY } from '../../utils/health'
import usePageTitle from '../../hooks/usePageTitle'

export default function AdminHealth() {
  usePageTitle('Health Guide · Admin')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [state, setState] = useState({ status: 'loading' })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250)
    return () => clearTimeout(t)
  }, [query])

  const load = useCallback(async () => {
    try {
      const { guides } = await adminApi.healthGuides({ q: debounced, category })
      setState({ status: 'ready', guides })
    } catch (err) {
      setState({ status: 'error', message: err.message })
    }
  }, [debounced, category])
  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      const r = await adminApi.deleteHealthGuide(deleteTarget.slug)
      setNotice({ type: 'ok', text: r.message })
      load()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="abs-icon" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search health topics" aria-label="Search health topics" className="auth-input !pr-9" />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted"><X size={14} /></button>}
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className="auth-input !pl-4 md:max-w-xs">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      <Notice notice={notice} onDone={() => setNotice(null)} />

      {state.status === 'loading' && <LoadingState label="Loading health topics…" />}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={load} />}
      {state.status === 'ready' && (state.guides.length === 0 ? (
        <EmptyState emoji="🔍" title="No health topics found" />
      ) : (
        <div className="card !p-0 overflow-hidden">
          <p className="px-4 py-2.5 text-xs text-text-muted border-b border-border">{state.guides.length} topic{state.guides.length === 1 ? '' : 's'}</p>
          <ul className="divide-y divide-border">
            {state.guides.map((g) => (
              <li key={g.slug} className="flex items-center gap-3 px-4 py-3">
                <span className="text-xl" aria-hidden="true">{CATEGORY_BY_ID[g.category]?.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-main text-sm">{g.title}
                    {g.adminEditedAt && <span className="tag bg-tint-blue text-text-main !px-2 !py-0.5 ml-2">Edited</span>}
                  </p>
                  <p className="text-xs text-text-muted">
                    {CATEGORY_BY_ID[g.category]?.label} · <span className={`tag !px-1.5 !py-0 ${SEVERITY[g.severity]?.cls}`}>{SEVERITY[g.severity]?.label}</span> · {g.species.join(' & ')}
                  </p>
                </div>
                <Link to={`/admin/health/${g.slug}`} className="btn-outline !px-3 inline-flex items-center gap-1.5"><Pencil size={14} /> Edit</Link>
                <button onClick={() => setDeleteTarget(g)} aria-label={`Remove ${g.title}`}
                  className="p-2 rounded-lg border border-border text-text-muted hover:text-red-600 hover:border-red-200 hover:bg-red-50"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <ConfirmDialog open={!!deleteTarget} danger loading={deleting} confirmLabel="Remove topic"
        title={`Remove "${deleteTarget?.title}"?`}
        message="The topic disappears from the Health Guide, and breed pages stop linking to it. Use this for outdated guidance."
        onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
