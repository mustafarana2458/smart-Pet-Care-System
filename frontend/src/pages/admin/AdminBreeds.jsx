/**
 * Admin → Breeds (report FR-13 "Manage Breed Information"): search the breed health profiles,
 * open one to edit it, or delete an outdated one ("Admin deletes outdated data").
 * Deleted profiles disappear from the app; `npm run seed -- --reset` restores the originals.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, X, Pencil, Trash2 } from 'lucide-react'
import { adminApi } from '../../api/admin'
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Notice } from '../../components/admin/AdminForm'
import { TIER_LABEL } from '../../utils/breeds'
import { PET_TYPE_EMOJI } from '../../utils/pets'
import usePageTitle from '../../hooks/usePageTitle'

const SPECIES = [{ id: '', label: 'All' }, { id: 'dog', label: 'Dogs' }, { id: 'cat', label: 'Cats' }]

export default function AdminBreeds() {
  usePageTitle('Breeds · Admin')
  const [params, setParams] = useSearchParams()
  const species = params.get('species') || ''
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
      const { breeds } = await adminApi.breeds({ q: debounced, species })
      setState({ status: 'ready', breeds })
    } catch (err) {
      setState({ status: 'error', message: err.message })
    }
  }, [debounced, species])
  useEffect(() => { load() }, [load])

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      const r = await adminApi.deleteBreed(deleteTarget.slug)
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
        <div className="flex bg-parchment border border-border rounded-xl p-1 shadow-card shrink-0" role="tablist" aria-label="Species">
          {SPECIES.map((s) => (
            <button key={s.id} role="tab" aria-selected={species === s.id}
              onClick={() => setParams(s.id ? { species: s.id } : {}, { replace: true })}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${species === s.id ? 'bg-dark text-cream' : 'text-text-soft hover:text-text-main'}`}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="abs-icon" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search breeds" aria-label="Search breeds" className="auth-input !pr-9" />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted"><X size={14} /></button>}
        </div>
      </div>

      <Notice notice={notice} onDone={() => setNotice(null)} />

      {state.status === 'loading' && <LoadingState label="Loading breed profiles…" />}
      {state.status === 'error' && <ErrorState message={state.message} onRetry={load} />}
      {state.status === 'ready' && (state.breeds.length === 0 ? (
        <EmptyState emoji="🔍" title="No breed profiles found" description={debounced ? `Nothing matches "${debounced}".` : undefined} />
      ) : (
        <div className="card !p-0 overflow-hidden">
          <p className="px-4 py-2.5 text-xs text-text-muted border-b border-border">{state.breeds.length} breed profile{state.breeds.length === 1 ? '' : 's'}</p>
          <ul className="divide-y divide-border">
            {state.breeds.map((b) => (
              <li key={b.slug} className="flex items-center gap-3 px-4 py-3">
                <span className="text-xl" aria-hidden="true">{PET_TYPE_EMOJI[b.species]}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-main text-sm">{b.name}
                    {b.adminEditedAt && <span className="tag bg-tint-blue text-text-main !px-2 !py-0.5 ml-2">Edited</span>}
                  </p>
                  <p className="text-xs text-text-muted">{TIER_LABEL[b.tier]} · {b.issueCount} health issue{b.issueCount === 1 ? '' : 's'}</p>
                </div>
                <Link to={`/admin/breeds/${b.slug}`} className="btn-outline !px-3 inline-flex items-center gap-1.5"><Pencil size={14} /> Edit</Link>
                {b.required ? (
                  <span className="w-[34px]" title="Needed by the app; cannot be deleted" />
                ) : (
                  <button onClick={() => setDeleteTarget(b)} aria-label={`Delete ${b.name}`}
                    className="p-2 rounded-lg border border-border text-text-muted hover:text-red-600 hover:border-red-200 hover:bg-red-50"><Trash2 size={15} /></button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}

      <ConfirmDialog open={!!deleteTarget} danger loading={deleting} confirmLabel="Delete profile"
        title={`Delete ${deleteTarget?.name}?`}
        message="The profile disappears from Breed Health, pet profiles and AI results. Use this for outdated profiles."
        onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
