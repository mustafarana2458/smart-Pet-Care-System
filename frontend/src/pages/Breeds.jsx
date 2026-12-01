/**
 * Breed browser: /breeds?species=dog&q=lab
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { breedsApi } from '../api/breeds'
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States'
import { SIZE_LABEL } from '../utils/breeds'
import { PET_TYPE_EMOJI } from '../utils/pets'
import usePageTitle from '../hooks/usePageTitle'
import HealthDisclaimer from '../components/health/HealthDisclaimer'

const TABS = [{ id: 'dog', label: '🐕 Dogs' }, { id: 'cat', label: '🐈 Cats' }]

export default function Breeds() {
  usePageTitle('Breed Health')
  const [params, setParams] = useSearchParams()
  const species = params.get('species') === 'cat' ? 'cat' : 'dog'
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [breeds, setBreeds] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250)
    return () => clearTimeout(t)
  }, [query])

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const { breeds } = await breedsApi.list({ species, q: debounced })
      setBreeds(breeds)
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [species, debounced])

  useEffect(() => { load() }, [load])

  const detailed = breeds.filter((b) => b.tier !== 'basic')
  const basic = breeds.filter((b) => b.tier === 'basic')

  return (
    <div className="p-4 sm:p-7">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-text-main">Breed Health</h1>
        <p className="text-sm text-text-muted mt-0.5">Common health issues, care and heat tolerance by breed.</p>
      </div>

      <div className="mb-5"><HealthDisclaimer compact /></div>

      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="flex bg-parchment border border-border rounded-xl p-1 shadow-card shrink-0" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={species === t.id}
              onClick={() => setParams({ species: t.id }, { replace: true })}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition-colors
                          ${species === t.id ? 'bg-dark text-cream' : 'text-text-soft hover:bg-cream-light'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-2 bg-parchment border border-border rounded-xl px-4 py-2.5 shadow-card">
          <Search size={15} className="text-text-muted shrink-0" />
          <input className="flex-1 bg-transparent outline-none text-sm text-text-main placeholder:text-text-muted font-body"
            placeholder="Search breeds…" aria-label="Search breeds" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="text-text-muted"><X size={15} /></button>}
        </div>
      </div>

      {status === 'loading' && <LoadingState label="Loading breeds…" />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}
      {status === 'ready' && breeds.length === 0 && <EmptyState emoji="🔍" title="No breeds found" description="Try another name." />}

      {status === 'ready' && detailed.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
          {detailed.map((b) => (
            <Link key={b.slug} to={`/breeds/${b.slug}`} className="card !p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all">
              <p className="font-semibold text-text-main">{PET_TYPE_EMOJI[b.species]} {b.name}</p>
              <p className="text-xs text-text-muted mt-1">
                {b.isMixed ? 'Mixed / local guidance' : `${SIZE_LABEL[b.sizeGroup] || 'Size varies'} · ${b.issueCount} health issue${b.issueCount === 1 ? '' : 's'}`}
                {!b.detectable && !b.isMixed && ' · choose manually'}
              </p>
            </Link>
          ))}
        </div>
      )}

      {status === 'ready' && basic.length > 0 && (
        <div className="card">
          <h2 className="font-display text-sm font-bold text-text-main mb-1">Other breeds</h2>
          <p className="text-xs text-text-muted mb-3">Basic profiles: no breed-specific health data yet, general guidance applies.</p>
          <div className="flex flex-wrap gap-2">
            {basic.map((b) => (
              <Link key={b.slug} to={`/breeds/${b.slug}`} className="text-xs px-3 py-1.5 rounded-full bg-cream-light text-text-soft hover:bg-cream">
                {b.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
