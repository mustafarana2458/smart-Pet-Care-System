/**
 * Vet Locator (all of Pakistan): city + area, search, service filters, "nearest to me",
 * area search ("Valencia Lahore"), in-map driving routes, map + list.
 *
 * Two map modes (toggle above the map, choice remembered in this browser):
 *   - Google Map (default when a key is set): Google map with Google Places vet clinics PLUS
 *     our own clinics (different pins). Google results are fetched for the current city/area,
 *     kept only in page state (never stored), and de-duplicated against ours (utils/clinicMerge).
 *   - Our Map: the MapLibre 3D map (ClinicMap) with our 85 clinics; Leaflet (ClinicMapLite) when
 *     WebGL is missing or the 3D map fails. `/vets?map=lite|2d|3d` forces one for testing.
 * Automatic fallback: no key, invalid key, quota reached, Google script failing or slower than
 * 5 s, or no internet -> Our Map with a short note. Never a blank map or an error page.
 * Google content (clinics, area positions, routes) is only ever shown with the Google map;
 * Our Map uses OpenStreetMap Nominatim for area search and OSRM for routes (via our server).
 *
 * Default view: if location permission was ALREADY granted, the user's city (nearest city within
 * 40 km) sorted by distance; otherwise all of Pakistan. The page never asks for location by itself.
 * `/vets?service=emergency` pre-selects the 24/7 emergency filter (used by emergency health topics).
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, LocateFixed, Info, MapPinned, Car, ExternalLink } from 'lucide-react'
import { clinicsApi } from '../api/clinics'
import { geoApi } from '../api/geo'
import ClinicCard from '../components/vets/ClinicCard'
import { ErrorState, EmptyState, Spinner } from '../components/ui/States'
import ErrorBoundary from '../components/ui/ErrorBoundary'
import { SERVICE_FILTERS, geolocationErrorMessage, nearestCity, cityBounds, formatTrip, directionsUrl, CITY_CENTERS } from '../utils/clinics'
import { mergeClinics, matchesQuery } from '../utils/clinicMerge'
import { detectMapSupport } from '../utils/mapSupport'
import {
  loadGoogleMaps, onGoogleAuthFailure, searchVetsInBounds, searchVetsNearby, findArea, computeDrivingRoute, unavailableMessage,
} from '../components/vets/google/googleMaps'
import { useTheme } from '../theme/ThemeContext'
import usePageTitle from '../hooks/usePageTitle'

// Loaded separately so a map problem can never break the clinic list
const ClinicMap = lazy(() => import('../components/vets/ClinicMap'))
const ClinicMapLite = lazy(() => import('../components/vets/ClinicMapLite'))
const GoogleClinicMap = lazy(() => import('../components/vets/GoogleClinicMap'))

const PAGE_SIZE = 30 // clinic cards shown at a time ("Show more" adds the next 30)
const GEO_OPTIONS = { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
const AREA_RADIUS_KM = 5
const MAP_PREF_KEY = 'spc-vet-map' // 'google' | 'ours' (a display preference only)

const readMapPref = () => { try { return localStorage.getItem(MAP_PREF_KEY) === 'ours' ? 'ours' : 'google' } catch { return 'google' } }
const saveMapPref = (v) => { try { localStorage.setItem(MAP_PREF_KEY, v) } catch { /* private mode: fine */ } }

export default function VetLocator() {
  usePageTitle('Vet Locator')
  const [params] = useSearchParams()
  const { result: themeResult } = useTheme()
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

  const [clinics, setClinics] = useState([]) // ours, from our server
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const cardRefs = useRef({})
  const mapSupport = useMemo(() => detectMapSupport(params.get('map')), []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Google Map mode ──
  const [mapPref, setMapPref] = useState(readMapPref)
  const [google, setGoogle] = useState({ status: 'idle', reason: '', libs: null, mapId: '' }) // idle|loading|ready|failed|off
  const [googleClinics, setGoogleClinics] = useState([])
  const [googleBusy, setGoogleBusy] = useState(false)
  const [searchBounds, setSearchBounds] = useState(null) // set by "Search this area"
  const useGoogle = mapPref === 'google' && google.status === 'ready'

  // ── Area search and routes ──
  const [areaInput, setAreaInput] = useState('')
  const [areaCenter, setAreaCenter] = useState(null) // { name, lat, lng, provider: 'google'|'osm' }
  const [areaBusy, setAreaBusy] = useState(false)
  const [areaMsg, setAreaMsg] = useState('')
  const [route, setRoute] = useState(null) // { clinicId, coordinates, distanceMeters, durationSeconds, provider }
  const [routeBusyId, setRouteBusyId] = useState(null)
  const [routeMsg, setRouteMsg] = useState('')
  const pendingRoute = useRef(null)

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

  /** Google stopped working: drop everything that came from Google and show our map. */
  const googleFailed = useCallback((reason) => {
    if (import.meta.env.DEV) console.info(`[vets] Google Maps unavailable: ${reason}`)
    setGoogle((g) => ({ ...g, status: reason === 'nokey' ? 'off' : 'failed', reason }))
    setGoogleClinics([])
    setSearchBounds(null)
    setRoute((r) => (r?.provider === 'google' ? null : r))
    setSelectedId((id) => (id?.startsWith('g:') ? null : id))
  }, [])

  // Load Google when the Google map is wanted (on first visit, or when the user switches back)
  // (Not cancelled by its own status change to 'loading'; only by leaving the page.)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  useEffect(() => {
    if (mapPref !== 'google' || google.status !== 'idle') return
    setGoogle((g) => ({ ...g, status: 'loading' }))
    ;(async () => {
      try {
        const config = await geoApi.googleConfig()
        if (!config.enabled) throw Object.assign(new Error('no key'), { reason: 'nokey' })
        const libs = await loadGoogleMaps(config.apiKey)
        if (mounted.current) setGoogle({ status: 'ready', reason: '', libs, mapId: config.mapId })
      } catch (err) {
        if (mounted.current) googleFailed(err.reason || 'error')
      }
    })()
  }, [mapPref, google.status, googleFailed])

  // Invalid key / site not allowed / quota can be reported by Google at any time
  useEffect(() => onGoogleAuthFailure(() => googleFailed('auth')), [googleFailed])

  const chooseMap = (pref) => {
    saveMapPref(pref)
    setMapPref(pref)
    setRoute(null)
    setRouteMsg('')
    // Retry Google when chosen again after a temporary problem (offline, timeout)
    if (pref === 'google' && google.status === 'failed' && !['auth', 'denied', 'nokey'].includes(google.reason)) {
      setGoogle((g) => ({ ...g, status: 'idle', reason: '' }))
    }
    if (pref === 'ours') { setGoogleClinics([]); setSelectedId((id) => (id?.startsWith('g:') ? null : id)) }
  }

  /** Use a position: sort by distance and switch to the user's city (or all of Pakistan). */
  const applyPosition = useCallback((p) => {
    setUserPos(p)
    setAreaCenter(null)
    setSearchBounds(null)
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

  // The point distances are measured from: a searched area wins over the user's position
  const origin = areaCenter || userPos

  // ── Our clinics (from our server) ──
  // Only the latest request may update the list (an older, slower answer must not overwrite it)
  const loadSeq = useRef(0)
  const load = useCallback(async () => {
    const seq = ++loadSeq.current
    setStatus('loading')
    const chosen = SERVICE_FILTERS.filter((f) => activeFilters.includes(f.id))
    try {
      const { clinics } = await clinicsApi.list({
        q: debouncedQuery,
        ...(areaCenter ? {} : { city, area }),
        services: [...new Set(chosen.flatMap((f) => f.services))],
        open24h: chosen.some((f) => f.open24h),
        ...(origin ? { lat: origin.lat, lng: origin.lng } : {}),
        ...(areaCenter ? { radiusKm: AREA_RADIUS_KM } : {}),
      })
      if (seq !== loadSeq.current) return
      setClinics(clinics)
      setVisible(PAGE_SIZE)
      setStatus('ready')
    } catch (err) {
      if (seq !== loadSeq.current) return
      setError(err.message)
      setStatus('error')
    }
  }, [debouncedQuery, city, area, activeFilters, origin, areaCenter])

  useEffect(() => { load() }, [load])

  // ── Google clinics for the current view (Google Map mode only) ──
  const filtersOn = activeFilters.length > 0
  useEffect(() => {
    if (!useGoogle) return undefined
    if (filtersOn) { setGoogleClinics([]); return undefined } // service filters use our data only
    let request = null
    if (searchBounds) request = () => searchVetsInBounds(google.libs, searchBounds)
    else if (areaCenter) request = () => searchVetsNearby(google.libs, areaCenter, AREA_RADIUS_KM * 1000)
    else if (userPos) request = () => searchVetsNearby(google.libs, userPos, AREA_RADIUS_KM * 1000)
    else if (city && cityBounds(city, cities)) request = () => searchVetsInBounds(google.libs, cityBounds(city, cities))
    if (!request) { setGoogleClinics([]); return undefined } // all of Pakistan: our clinics, "Search this area" for Google
    let cancelled = false
    setGoogleBusy(true)
    request()
      .then((list) => { if (!cancelled) setGoogleClinics(list) })
      .catch((err) => { if (!cancelled) googleFailed(err.reason || 'error') })
      .finally(() => { if (!cancelled) setGoogleBusy(false) })
    return () => { cancelled = true }
  }, [useGoogle, google.libs, filtersOn, searchBounds, areaCenter, userPos, city, cities, googleFailed])

  // The list shown: ours, plus (Google mode) Google's clinics that are not already ours
  const shown = useMemo(() => {
    if (!useGoogle || status !== 'ready') return clinics
    const extra = googleClinics.filter((g) => matchesQuery(g, debouncedQuery))
    // "Search this area": our clinics in that rectangle only, so the map stays on the area
    const b = searchBounds
    const ours = b ? clinics.filter((c) => c.lat >= b.south && c.lat <= b.north && c.lng >= b.west && c.lng <= b.east) : clinics
    return mergeClinics(ours, extra, origin)
  }, [useGoogle, status, clinics, googleClinics, debouncedQuery, origin, searchBounds])

  // If Google drops out after an area was found with it, find the area again with OpenStreetMap
  // (a Google position may only be used on the Google map)
  useEffect(() => {
    if (useGoogle || areaCenter?.provider !== 'google') return
    const { query: text } = areaCenter
    setAreaCenter(null) // drop the Google position straight away, even if the new lookup fails
    runAreaSearch(text, false)
  }, [useGoogle, areaCenter]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleFilter = (id) =>
    setActiveFilters((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  const clearAll = () => {
    setQuery(''); setCity(''); setArea(''); setActiveFilters([])
    setAreaCenter(null); setAreaInput(''); setAreaMsg(''); setSearchBounds(null); setRoute(null)
  }

  const locate = () => {
    setLocationMsg('')
    if (!('geolocation' in navigator) || !window.isSecureContext) {
      setLocationMsg(geolocationErrorMessage(null))
      pendingRoute.current = null
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        applyPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      (err) => { setLocating(false); pendingRoute.current = null; setLocationMsg(geolocationErrorMessage(err)) },
      GEO_OPTIONS
    )
  }

  // ── Area search ("Valencia Lahore"): fly there, clinics within 5 km nearest first ──
  async function runAreaSearch(text, withGoogle = useGoogle) {
    const q = text.trim()
    if (q.length < 2) return
    setAreaBusy(true)
    setAreaMsg('')
    try {
      let found = null
      let provider = 'osm'
      if (withGoogle) {
        try {
          found = await findArea(google.libs, q)
          provider = 'google'
        } catch (err) {
          googleFailed(err.reason || 'error') // then fall through to OpenStreetMap
        }
      }
      if (provider === 'osm') found = (await geoApi.geocode(q)).result
      if (!found) {
        setAreaMsg(`No place called "${q}" was found in Pakistan. Try adding the city, e.g. "Johar Town Lahore".`)
        return
      }
      setSearchBounds(null)
      setRoute(null)
      setCity('') // the area may be in another city; the 5 km circle decides
      setAreaCenter({ ...found, provider, query: q })
    } catch (err) {
      setAreaMsg(err.message || 'Area search is not available right now.')
    } finally {
      setAreaBusy(false)
    }
  }

  const clearArea = () => { setAreaCenter(null); setAreaInput(''); setAreaMsg('') }

  // ── Driving route from the user's position to a clinic ──
  const computeRoute = useCallback(async (clinic, from) => {
    setRouteBusyId(clinic.id)
    setRouteMsg('')
    try {
      if (useGoogle) {
        const r = await computeDrivingRoute(google.libs, from, { lat: clinic.lat, lng: clinic.lng })
        const coordinates = r.path.map((p) => (typeof p.lat === 'function' ? [p.lng(), p.lat()] : [p.lng, p.lat]))
        setRoute({ clinicId: clinic.id, coordinates, distanceMeters: r.distanceMeters, durationSeconds: r.durationSeconds, provider: 'google' })
      } else {
        const r = await geoApi.route(from, clinic)
        setRoute({ clinicId: clinic.id, ...r, provider: 'osrm' })
      }
    } catch {
      setRoute(null)
      setRouteMsg("The route couldn't be loaded right now. Use \"Open in Google Maps\" / Directions instead.")
    } finally {
      setRouteBusyId(null)
    }
  }, [useGoogle, google.libs])

  const onRoute = (clinic) => {
    if (route?.clinicId === clinic.id) { setRoute(null); return }
    if (userPos) { computeRoute(clinic, userPos); return }
    // Needs the user's position first; continue once it arrives
    pendingRoute.current = clinic
    setRouteMsg('Allow location to draw the route from where you are.')
    locate()
  }

  useEffect(() => {
    if (userPos && pendingRoute.current) {
      const clinic = pendingRoute.current
      pendingRoute.current = null
      computeRoute(clinic, userPos)
    }
  }, [userPos, computeRoute])

  const select = (id) => {
    // A pin can belong to a card that is not shown yet: show enough cards to reach it
    const index = shown.findIndex((c) => c.id === id)
    if (index >= visible) setVisible(Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE)
    setSelectedId(id)
  }

  // Scroll the selected card into view (after render, so a card just revealed by "Show more" exists)
  useEffect(() => {
    if (selectedId) cardRefs.current[selectedId]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selectedId])

  const hasFilters = query || city || area || activeFilters.length > 0 || areaCenter
  const majorCities = cities.filter((c) => c.major)
  // In Google mode every major city is useful, even one with none of our clinics yet
  const googleOnlyCities = useGoogle
    ? Object.keys(CITY_CENTERS).filter((name) => !cities.some((c) => c.city === name))
    : []
  const otherTowns = cities.filter((c) => !c.major).sort((a, b) => a.city.localeCompare(b.city))
  const mapClinics = status === 'ready' ? shown : []
  const ourMapProps = { clinics: mapClinics, selectedId, onSelect: select, userPos: userPos || null, route }
  const anyOsm = shown.some((c) => c.osmData)
  const anyGoogle = shown.some((c) => c.google)
  const routeClinic = route ? shown.find((c) => c.id === route.clinicId) : null
  const fallbackNote = mapPref === 'google' && (google.status === 'failed' || google.status === 'off')
    ? unavailableMessage(google.reason) : ''

  const heading = areaCenter
    ? `Clinics within ${AREA_RADIUS_KM} km of ${areaCenter.name.split(',')[0]}`
    : useGoogle && searchBounds ? 'Clinics in this map area'
    : `${userPos ? 'Nearest clinics' : 'Clinics'}${city ? ` in ${city}` : ' in Pakistan'}`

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
        <select value={city} onChange={(e) => { setCity(e.target.value); setAreaCenter(null); setSearchBounds(null) }} aria-label="Filter by city"
          className="bg-parchment border border-border rounded-xl px-3 py-2.5 text-sm text-text-main shadow-card md:w-56">
          <option value="">All Pakistan{totalClinics ? ` (${totalClinics})` : ''}</option>
          {(majorCities.length > 0 || googleOnlyCities.length > 0) && (
            <optgroup label="Major cities">
              {majorCities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}
              {googleOnlyCities.map((name) => <option key={name} value={name}>{name} (Google Maps)</option>)}
            </optgroup>
          )}
          {otherTowns.length > 0 && (
            <optgroup label="Other towns">
              {otherTowns.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.count})</option>)}
            </optgroup>
          )}
        </select>
        {city && !areaCenter && areas.length > 1 && (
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

      {/* Area search: go to a neighbourhood and list clinics within 5 km */}
      <form className="flex gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); runAreaSearch(areaInput) }}>
        <div className="flex-1 flex items-center gap-2 bg-parchment border border-border rounded-xl px-4 py-2.5 shadow-card">
          <MapPinned size={15} className="text-text-muted shrink-0" />
          <input className="flex-1 min-w-0 bg-transparent outline-none text-sm text-text-main placeholder:text-text-muted font-body"
            placeholder="Go to an area, e.g. Valencia Lahore" aria-label="Go to an area"
            value={areaInput} onChange={(e) => setAreaInput(e.target.value)} />
          {(areaInput || areaCenter) && <button type="button" onClick={clearArea} aria-label="Clear area" className="text-text-muted"><X size={15} /></button>}
        </div>
        <button type="submit" disabled={areaBusy || areaInput.trim().length < 2}
          className="flex items-center justify-center gap-2 border border-dark text-dark text-sm font-semibold px-5 py-2.5 rounded-xl
                     hover:bg-cream transition-colors disabled:opacity-60 whitespace-nowrap">
          {areaBusy ? <Spinner size="sm" /> : null} {areaBusy ? 'Finding…' : 'Go'}
        </button>
      </form>

      {areaMsg && <p role="status" className="text-xs text-text-soft bg-cream-light border border-border rounded-lg px-3 py-2 mb-3">{areaMsg}</p>}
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
        <div className="lg:order-2 lg:sticky lg:top-20 lg:self-start lg:h-[calc(100vh-9rem)] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div role="group" aria-label="Map type" className="inline-flex rounded-xl border border-border bg-parchment p-0.5 shadow-card">
              {[['google', 'Google Map'], ['ours', 'Our Map']].map(([id, label]) => (
                <button key={id} type="button" onClick={() => chooseMap(id)} aria-pressed={mapPref === id}
                  disabled={id === 'google' && google.status === 'off'}
                  title={id === 'google' && google.status === 'off' ? 'No Google Maps key is set on the server' : undefined}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50
                              ${mapPref === id ? 'bg-dark text-cream' : 'text-text-soft hover:bg-cream-light'}`}>
                  {label}
                </button>
              ))}
            </div>
            {useGoogle && googleBusy && <span className="text-[11px] text-text-muted flex items-center gap-1.5"><Spinner size="sm" /> Searching Google Maps…</span>}
          </div>

          {fallbackNote && (
            <p role="status" className="text-xs text-text-soft bg-cream-light border border-border rounded-lg px-3 py-1.5">{fallbackNote}</p>
          )}
          {useGoogle && filtersOn && (
            <p className="text-xs text-text-soft bg-cream-light border border-border rounded-lg px-3 py-1.5">
              Service filters use our own clinic details, so Google Maps results are hidden while a filter is on.
            </p>
          )}

          {/* `isolate` keeps the map's own z-index layers below the sticky top bar and dialogs */}
          <div className="relative isolate h-72 sm:h-96 lg:h-auto lg:flex-1 lg:min-h-0 rounded-xl border border-border shadow-card overflow-hidden">
            <ErrorBoundary fallback={
              <div className="h-full flex items-center justify-center text-center p-6 bg-cream-light text-sm text-text-muted">
                The map couldn't load. Use the clinic list and the Directions buttons instead.
              </div>
            }>
              <Suspense fallback={<div className="h-full flex items-center justify-center bg-cream-light"><Spinner /></div>}>
                {mapPref === 'google' && (google.status === 'idle' || google.status === 'loading') ? (
                  <div className="h-full flex flex-col items-center justify-center gap-2 bg-cream-light text-xs text-text-muted">
                    <Spinner /> Loading Google Maps…
                  </div>
                ) : useGoogle ? (
                  // A crash inside the Google map also lands on our own map
                  <ErrorBoundary key="google" fallback={<ClinicMapLite {...ourMapProps} />}>
                    <GoogleClinicMap libs={google.libs} mapId={google.mapId} dark={!!themeResult.dark}
                      clinics={mapClinics} selectedId={selectedId} onSelect={select} userPos={userPos} route={route}
                      onSearchArea={(bounds) => { setAreaCenter(null); setSearchBounds(bounds) }} />
                  </ErrorBoundary>
                ) : mapSupport.mode === 'gl' ? (
                  // If the 3D map can't start (e.g. the GPU refuses a WebGL context), use the Leaflet map
                  <ErrorBoundary fallback={<ClinicMapLite {...ourMapProps} />}>
                    <ClinicMap {...ourMapProps} lowPower={mapSupport.lowPower} autoDowngrade={mapSupport.reason !== 'forced'} />
                  </ErrorBoundary>
                ) : (
                  <ClinicMapLite {...ourMapProps} />
                )}
              </Suspense>
            </ErrorBoundary>

            {route && (
              <div role="status" className="absolute left-1/2 -translate-x-1/2 bottom-14 z-20 flex items-center gap-2 max-w-[92%]
                              rounded-xl bg-parchment/95 border border-border px-3 py-2 text-xs text-text-main shadow-card backdrop-blur">
                <Car size={14} className="shrink-0 text-mid" />
                <span className="font-semibold whitespace-nowrap">{formatTrip(route.distanceMeters, route.durationSeconds)}</span>
                <span className="text-text-muted truncate hidden sm:inline">by car{routeClinic ? ` to ${routeClinic.name}` : ''}</span>
                {routeClinic && (
                  <a href={routeClinic.google ? routeClinic.googleMapsUrl : directionsUrl(routeClinic)} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-mid hover:text-dark whitespace-nowrap">
                    Open in Google Maps <ExternalLink size={11} />
                  </a>
                )}
                <button type="button" onClick={() => setRoute(null)} aria-label="Hide route" className="text-text-muted hover:text-dark"><X size={14} /></button>
              </div>
            )}
          </div>
          {route?.provider === 'osrm' && (
            <p className="text-[10px] text-text-muted">Route by <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer" className="underline">OSRM</a> using OpenStreetMap data.</p>
          )}
          {routeMsg && <p role="status" className="text-xs text-text-soft bg-cream-light border border-border rounded-lg px-3 py-1.5">{routeMsg}</p>}
        </div>

        {/* List */}
        <div className="lg:order-1 min-w-0">
          <h2 className="font-display text-base font-bold text-text-main mb-3">
            {heading}
            {status === 'ready' && <span className="ml-2 text-sm font-normal text-text-muted">({shown.length} found)</span>}
          </h2>

          {status === 'loading' && <div className="card flex justify-center py-10"><Spinner /></div>}
          {status === 'error' && <ErrorState message={error} onRetry={load} />}
          {status === 'ready' && shown.length === 0 && (
            <EmptyState emoji="🔍" title="No clinics found"
              description={useGoogle && !city && !origin && !searchBounds
                ? 'Pick a city, search an area or use "Nearest to me" to see Google Maps clinics too.'
                : 'Try another name or area, or remove some filters.'}
              action={hasFilters && <button onClick={clearAll} className="btn-outline">Clear filters</button>} />
          )}
          {status === 'ready' && shown.length > 0 && (
            <div className="stagger space-y-3">
              {shown.slice(0, visible).map((c) => (
                <ClinicCard key={c.id} clinic={c} selected={selectedId === c.id} onSelect={select}
                  onRoute={onRoute} routeActive={route?.clinicId === c.id} routeBusy={routeBusyId === c.id}
                  ref={(el) => { cardRefs.current[c.id] = el }} />
              ))}
              {shown.length > visible && (
                <button onClick={() => setVisible((v) => v + PAGE_SIZE)} className="btn-outline w-full">
                  Show more ({shown.length - visible} more)
                </button>
              )}
            </div>
          )}

          {status === 'ready' && (anyOsm || anyGoogle) && (
            <p className="text-[11px] text-text-muted mt-4">
              {anyOsm && <>Some clinic data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a> (ODbL). </>}
              {anyGoogle && <>Cards marked <span className="google-maps-attribution" translate="no">Google Maps</span> come from Google; ratings are Google users&apos; reviews, not checked by us.</>}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
