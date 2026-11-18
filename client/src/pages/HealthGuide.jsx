/**
 * Health Guide: searchable, filterable list of health topics for dogs and cats.
 * Filters live in the URL (?species=dog&category=parasites&q=tick) so links can pre-select them.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, X, Users } from 'lucide-react'
import { healthApi } from '../api/healthGuides'
import HealthDisclaimer from '../components/health/HealthDisclaimer'
import SeasonalAlert from '../components/health/SeasonalAlert'
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States'
import { CATEGORIES, CATEGORY_BY_ID, SEVERITY } from '../utils/health'
import { PET_TYPE_EMOJI } from '../utils/pets'
import usePageTitle from '../hooks/usePageTitle'

const SPECIES_TABS = [
  { id: 'all', label: 'All' },
  { id: 'dog', label: '🐕 Dogs' },
  { id: 'cat', label: '🐈 Cats' },
]

export default function HealthGuide() {
  usePageTitle('Health Guide')
  const [params, setParams] = useSearchParams()
  const species = ['dog', 'cat'].includes(params.get('species')) ? params.get('species') : 'all'
  const category = CATEGORY_BY_ID[params.get('category')] ? params.get('category') : 'all'
  const q = params.get('q') || ''

  const [query, setQuery] = useState(q) // input value (debounced into the URL)
  const [guides, setGuides] = useState([])
  const [counts, setCounts] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'all') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  // Debounce typing → URL
  useEffect(() => {
    const t = setTimeout(() => { if (query.trim() !== q) setParam('q', query.trim()) }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const sp = species === 'all' ? undefined : species
      const [list, cats] = await Promise.all([
        healthApi.list({ species: sp, category: category === 'all' ? undefined : category, q }),
        healthApi.categories(sp),
      ])
      setGuides(list.guides)
      setCounts(cats)
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [species, category, q])

  useEffect(() => { load() }, [load])

  return (
    <div className="p-4 sm:p-7">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-text-main">Health Guide</h1>
        <p className="text-sm text-text-muted mt-0.5">Common diseases, parasites, emergencies, vaccinations and care tips for dogs and cats in Pakistan.</p>
        <Link to="/breeds" className="inline-block text-sm font-semibold text-mid hover:text-dark mt-1">Looking for a specific breed? Browse breed health →</Link>
      </div>

      <div className="space-y-3 mb-5">
        <HealthDisclaimer />
        <SeasonalAlert />
      </div>

      {/* Species + search */}
      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="flex bg-parchment border border-border rounded-xl p-1 shadow-card shrink-0" role="tablist">
          {SPECIES_TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={species === t.id} onClick={() => setParam('species', t.id)}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition-colors
                          ${species === t.id ? 'bg-dark text-cream' : 'text-text-soft hover:bg-cream-light'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-2 bg-parchment border border-border rounded-xl px-4 py-2.5 shadow-card">
          <Search size={15} className="text-text-muted shrink-0" />
          <input className="flex-1 bg-transparent outline-none text-sm text-text-main placeholder:text-text-muted font-body"
            placeholder="Search by disease, symptom or keyword (e.g. vomiting, ticks, rabies)…"
            aria-label="Search health topics" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search" className="text-text-muted hover:text-text-main">
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Category chips (real counts) */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-5 -mx-1 px-1">
        <button onClick={() => setParam('category', 'all')}
          className={`filter-btn shrink-0 ${category === 'all' ? 'active' : ''}`}>
          All topics{counts && ` (${counts.total})`}
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => setParam('category', c.id)}
            className={`filter-btn shrink-0 ${category === c.id ? 'active' : ''}`}>
            {c.emoji} {c.label}{counts && ` (${counts.counts[c.id] ?? 0})`}
          </button>
        ))}
      </div>

      {status === 'loading' && <LoadingState label="Loading health topics…" />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}
      {status === 'ready' && guides.length === 0 && (
        <EmptyState emoji="🔍" title="No topics found"
          description={q ? `Nothing matches "${q}". Try another word or clear the filters.` : 'No topics in this category yet.'}
          action={(q || category !== 'all' || species !== 'all') && (
            <button onClick={() => { setQuery(''); setParams({}, { replace: true }) }} className="btn-outline">Clear filters</button>
          )} />
      )}

      {status === 'ready' && guides.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {guides.map((g) => {
            const cat = CATEGORY_BY_ID[g.category]
            return (
              <Link key={g.slug} to={`/health/${g.slug}`}
                className="card flex gap-3 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                <div className={`w-11 h-11 ${cat.bg} rounded-xl flex items-center justify-center text-2xl shrink-0`}>{cat.emoji}</div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-base font-bold text-text-main leading-snug">{g.title}</h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 mb-2">
                    <span className={`tag ${SEVERITY[g.severity].cls}`}>{SEVERITY[g.severity].label}</span>
                    <span className="tag bg-cream-light text-text-soft">{g.species.map((s) => PET_TYPE_EMOJI[s]).join(' ')}</span>
                    {g.zoonotic && (
                      <span className="tag bg-purple-100 text-purple-700" title="Can spread to people">
                        <Users size={11} className="mr-1" /> Spreads to people
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed line-clamp-3">{g.summary}</p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
