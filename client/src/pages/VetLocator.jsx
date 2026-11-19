/**
 * Vet Locator (all of Pakistan): city + area, search, service filters, "nearest to me", map + list.
 * Default view: if location permission was ALREADY granted, the user's city (nearest city within
 * 40 km) sorted by distance; otherwise all of Pakistan. The page never asks for location by itself.
 * `/vets?service=emergency` pre-selects the 24/7 emergency filter (used by emergency health topics).
 * Map: MapLibre 3D map (ClinicMap); falls back to the Leaflet map (ClinicMapLite) when WebGL is
 * missing or the 3D map fails. `/vets?map=lite|2d|3d` forces a mode for testing.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, LocateFixed, Info } from 'lucide-react'
import { clinicsApi } from '../api/clinics'
import ClinicCard from '../components/vets/ClinicCard'
import { ErrorState, EmptyState, Spinner } from '../components/ui/States'
import ErrorBoundary from '../components/ui/ErrorBoundary'
import { SERVICE_FILTERS, geolocationErrorMessage, nearestCity } from '../utils/clinics'
import { detectMapSupport } from '../utils/mapSupport'
import usePageTitle from '../hooks/usePageTitle'

// Loaded separately so a map problem can never break the clinic list
const ClinicMap = lazy(() => import('../components/vets/ClinicMap'))
const ClinicMapLite = lazy(() => import('../components/vets/ClinicMapLite'))

const PAGE_SIZE = 30 // clinic cards shown at a time ("Show more" adds the next 30)
const GEO_OPTIONS = { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }

export default function VetLocator() {
  usePageTitle('Vet Locator')
  const [params] = useSearchParams()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [city, setCity] = useState('')
  const [cities, setCities] = useState([])
  const [totalClinics, setTotalClinics] = useState(0)
  const [area, setArea] = useState('')
  const [areas, setAreas] = useState([])
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [activeFilters, setActiveFilters] = useState(() => (params.get('service') === 'emergency' ? ['emergency24'] : []))

  const [userPos, setUserPos] = useState(null)
  const [locating, setLocating] = useState(false)
  const [locationMsg, setLocationMsg] = useState('')

  const [clinics, setClinics] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const cardRefs = useRef({})
  const mapSupport = useMemo(() => detectMapSupport(params.get('map')), []) // eslint-disable-line react-hooks/exhaustive-deps

  // Debounce typing
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    clinicsApi.cities().then(({ cities, total }) => { setCities(cities); setTotalClinics(total) }).catch(() => {})
  }, [])

  // Areas belong to the chosen city
  useEffect(() => {
    setArea('')
    if (!city) { setAreas([]); return }
    clinicsApi.areas(city).then(({ areas }) => setAreas(areas)).catch(() => setAreas([]))
  }, [city])

  /** Use a position: sort by distance and switch to the user's city (or all of Pakistan). */
  const applyPosition = useCallback((p) => {
    setUserPos(p)
    const mine = nearestCity(p, cities)
    setCity(mine || '')
    setLocationMsg(mine ? '' : 'No listed clinics within 40 km of you, so all of Pakistan is shown, nearest first.')
  }, [cities])

  // Default view: the user's city, but only if location was already allowed (no prompt on load)
  const autoLocated = useRef(false)
  useEffect(() => {
    if (autoLocated.current || cities.length === 0 || !navigator.permissions || !window.isSecureContext) return
    autoLocated.current = true
    navigator.permissions.query({ name: 'geolocation' }).then((perm) => {
      if (perm.state !== 'granted') return
      navigator.geolocation.getCurrentPosition(
        (pos) => applyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}, // stay on all of Pakistan
        GEO_OPTIONS
      )
    }).catch(() => {})
  }, [cities, applyPosition])

  const load = useCallback(async () => {
    setStatus('loading')
    const chosen = SERVICE_FILTERS.filter((f) => activeFilters.includes(f.id))
    try {
      const { clinics } = await clinicsApi.list({
        q: debouncedQuery,
        city,
        area,
        services: [...new Set(chosen.flatMap((f) => f.services))],
        open24h: chosen.some((f) => f.open24h),
        ...(userPos ? { lat: userPos.lat, lng: userPos.lng } : {}),
      })
      setClinics(clinics)
      setVisible(PAGE_SIZE)
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [debouncedQuery, city, area, activeFilters, userPos])

  useEffect(() => { load() }, [load])

  const toggleFilter = (id) =>
    setActiveFilters((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  const clearAll = () => { setQuery(''); setCity(''); setArea(''); setActiveFilters([]) }

  const locate = () => {
    setLocationMsg('')
    if (!('geolocation' in navigator) || !window.isSecureContext) {
      setLocationMsg(geolocationErrorMessage(null))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        applyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      (err) => { setLocating(false); setLocationMsg(geolocationErrorMessage(err)) },
      GEO_OPTIONS
    )
  }

  const select = (id) => {
    // A pin can belong to a card that is not shown yet: show enough cards to reach it
    const index = clinics.findIndex((c) => c.id === id)
    if (index >= visible) setVisible(Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE)
    setSelectedId(id)
  }

  // Scroll the selected card into view (after render, so a card just revealed by "Show more" exists)
  useEffect(() => {
    if (selectedId) cardRefs.current[selectedId]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selectedId])

  const hasFilters = query || city || area || activeFilters.length > 0
  const majorCities = cities.filter((c) => c.major)
  const otherTowns = cities.filter((c) => !c.major).sort((a, b) => a.city.localeCompare(b.city))
  const mapProps = { clinics: status === 'ready' ? clinics : [], selectedId, onSelect: select, userPos }
  const anyOsm = clinics.some((c) => c.osmData)

  return (
    <div className="p-4 sm:p-7">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-text-main">Vet Locator</h1>
        <p className="text-sm text-text-muted mt-0.5">Veterinary clinics and animal hospitals across Pakistan.</p>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 mb-5 text-sm text-amber-900">
        <Info size={16} className="shrink-0 mt-0.5" />
        <span>Clinic details come from public sources and may have changed. <strong>Call before visiting</strong>, especially in an emergency.</span>
      </div>

      {/* Search row */}
      <div className="flex flex-col md:flex-row gap-3 mb-3">
        <div className="flex-1 flex items-center gap-2 bg-parchment border border-border rounded-xl px-4 py-2.5 shadow-card">
          <Search size={15} className="text-text-muted shrink-0" />
          <input className="flex-1 bg-transparent outline-none text-sm text-text-main placeholder:text-text-muted font-body"
            placeholder="Search by clinic name, area or city (e.g. DHA, Gulshan)…" aria-label="Search clinics"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search" className="text-text-muted"><X size={15} /></button>}
        </div>
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Filter by city"
          className="bg-parchment border border-border rounded-xl px-3 py-2.5 text-sm text-text-main shadow-card md:w-56">
          <option value="">All Pakistan{totalClinics ? ` (${totalClinics})` : ''}</option>
          {majorCities.length > 0 && (
            <optgroup label="Major cities">
              {majorCities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}
            </optgroup>
          )}
          {otherTowns.length > 0 && (
            <optgroup label="Other towns">
              {otherTowns.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}
            </optgroup>
          )}
        </select>
        {city && areas.length > 1 && (
          <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Filter by area"
            className="bg-parchment border border-border rounded-xl px-3 py-2.5 text-sm text-text-main shadow-card md:w-48">
            <option value="">All areas</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
        <button onClick={locate} disabled={locating}
          className="flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                     px-5 py-2.5 rounded-xl hover:bg-mid transition-colors whitespace-nowrap disabled:opacity-70">
          {locating ? <Spinner size="sm" className="border-cream border-t-transparent" /> : <LocateFixed size={15} />}
          {locating ? 'Finding you…' : userPos ? 'Update my location' : 'Nearest to me'}
        </button>
      </div>

      {locationMsg && <p role="status" className="text-xs text-text-soft bg-cream-light border border-border rounded-lg px-3 py-2 mb-3">{locationMsg}</p>}

      {/* Service filters */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-1 px-1">
        {SERVICE_FILTERS.map((f) => (
          <button key={f.id} onClick={() => toggleFilter(f.id)} aria-pressed={activeFilters.includes(f.id)}
            className={`filter-btn shrink-0 ${activeFilters.includes(f.id) ? 'active' : ''}`}>{f.label}</button>
        ))}
        {hasFilters && <button onClick={clearAll} className="text-xs font-semibold text-mid hover:text-dark px-2 shrink-0">Clear</button>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-5">
        {/* Map (above the list on phones, sticky on the right on desktop) */}
        <div className="lg:order-2">
          {/* `isolate` keeps the map's own z-index layers below the sticky top bar and dialogs */}
          <div className="isolate h-72 sm:h-96 lg:h-[calc(100vh-9rem)] lg:sticky lg:top-20 rounded-xl border border-border shadow-card overflow-hidden">
            <ErrorBoundary fallback={
              <div className="h-full flex items-center justify-center text-center p-6 bg-cream-light text-sm text-text-muted">
                The map couldn't load. Use the clinic list and the Directions buttons instead.
              </div>
            }>
              <Suspense fallback={<div className="h-full flex items-center justify-center bg-cream-light"><Spinner /></div>}>
                {mapSupport.mode === 'gl' ? (
                  // If the 3D map can't start (e.g. the GPU refuses a WebGL context), use the Leaflet map
                  <ErrorBoundary fallback={<ClinicMapLite {...mapProps} />}>
                    <ClinicMap {...mapProps} lowPower={mapSupport.lowPower} autoDowngrade={mapSupport.reason !== 'forced'} />
                  </ErrorBoundary>
                ) : (
                  <ClinicMapLite {...mapProps} />
                )}
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>

        {/* List */}
        <div className="lg:order-1 min-w-0">
          <h2 className="font-display text-base font-bold text-text-main mb-3">
            {userPos ? 'Nearest clinics' : 'Clinics'}{city ? ` in ${city}` : ' in Pakistan'}
            {status === 'ready' && <span className="ml-2 text-sm font-normal text-text-muted">({clinics.length} found)</span>}
          </h2>

          {status === 'loading' && <div className="card flex justify-center py-10"><Spinner /></div>}
          {status === 'error' && <ErrorState message={error} onRetry={load} />}
          {status === 'ready' && clinics.length === 0 && (
            <EmptyState emoji="🔍" title="No clinics found"
              description="Try another name or area, or remove some filters."
              action={hasFilters && <button onClick={clearAll} className="btn-outline">Clear filters</button>} />
          )}
          {status === 'ready' && clinics.length > 0 && (
            <div className="space-y-3">
              {clinics.slice(0, visible).map((c) => (
                <ClinicCard key={c.id} clinic={c} selected={selectedId === c.id} onSelect={select}
                  ref={(el) => { cardRefs.current[c.id] = el }} />
              ))}
              {clinics.length > visible && (
                <button onClick={() => setVisible((v) => v + PAGE_SIZE)} className="btn-outline w-full">
                  Show more ({clinics.length - visible} more)
                </button>
              )}
            </div>
          )}

          {status === 'ready' && anyOsm && (
            <p className="text-[11px] text-text-muted mt-4">
              Some clinic data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a> (ODbL).
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
