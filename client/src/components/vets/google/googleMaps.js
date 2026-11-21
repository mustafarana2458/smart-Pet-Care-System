/**
 * Google Map mode of the Vet Locator: loads the Maps JavaScript API and wraps the three Google
 * services we use (Places API (New) text/nearby search and the Routes API).
 *
 * Every call is guarded, so a Google problem can only ever switch the page to our own map:
 *   - no internet, script blocked or slower than 5 s           -> GoogleUnavailable('offline'|'load'|'timeout')
 *   - invalid key / site not allowed / quota (gm_authFailure)  -> 'auth' (reported via onGoogleAuthFailure)
 *   - Places or Routes refused, over quota or slower than 5 s   -> 'quota' | 'denied' | 'timeout' | 'error'
 * VetLocator.jsx catches these and shows our MapLibre map with a short note.
 *
 * Google's terms: Places content is used ONLY together with this Google map and never stored
 * (no localStorage, no database, no cache); place IDs could be kept but we have no need to.
 *
 * Testing (development builds only): /vets?gmaps=offline|timeout|quota|auth simulates a failure.
 */

export const GOOGLE_TIMEOUT_MS = 5000

export class GoogleUnavailable extends Error {
  constructor(reason, detail = '') {
    super(`Google Maps unavailable (${reason})${detail ? `: ${detail}` : ''}`)
    this.reason = reason
  }
}

/** Development-only failure simulation from the URL (?gmaps=quota etc.). */
const simulated = () => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return ''
  return new URLSearchParams(window.location.search).get('gmaps') || ''
}

const withTimeout = (promise, ms = GOOGLE_TIMEOUT_MS) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new GoogleUnavailable('timeout')), ms)
  promise.then((v) => { clearTimeout(t); resolve(v) }, (e) => { clearTimeout(t); reject(e) })
})

// ── Auth failures (invalid key, referrer not allowed, over quota) ──
// Google reports these through one global callback, possibly after the map has appeared.
const authListeners = new Set()
let authFailed = false
if (typeof window !== 'undefined') {
  window.gm_authFailure = () => {
    authFailed = true
    authListeners.forEach((fn) => fn())
  }
}
export function onGoogleAuthFailure(fn) {
  authListeners.add(fn)
  return () => authListeners.delete(fn)
}

// ── Script loader ──
let loading = null

/**
 * Loads the Maps JavaScript API once. Resolves with the libraries we use.
 * A failed load (offline/timeout) can be retried; an auth failure needs a page reload.
 */
export function loadGoogleMaps(apiKey) {
  const sim = simulated()
  if (sim === 'offline' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return Promise.reject(new GoogleUnavailable('offline'))
  }
  if (sim === 'timeout') return withTimeout(new Promise(() => {}), GOOGLE_TIMEOUT_MS)
  if (sim === 'auth' || authFailed) return Promise.reject(new GoogleUnavailable('auth'))
  if (!apiKey) return Promise.reject(new GoogleUnavailable('nokey'))
  if (loading) return loading

  loading = withTimeout(new Promise((resolve, reject) => {
    if (window.google?.maps?.importLibrary) { resolve(); return }
    const callback = '__spcGoogleMapsReady'
    window[callback] = () => { delete window[callback]; resolve() }
    const params = new URLSearchParams({ key: apiKey, v: 'weekly', loading: 'async', callback, language: 'en', region: 'PK' })
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`
    script.async = true
    script.onerror = () => { script.remove(); reject(new GoogleUnavailable('load')) }
    document.head.appendChild(script)
  }))
    .then(async () => {
      const g = window.google.maps
      const [maps, marker, places, routes, core] = await Promise.all(
        ['maps', 'marker', 'places', 'routes', 'core'].map((lib) => g.importLibrary(lib)),
      )
      if (authFailed) throw new GoogleUnavailable('auth')
      return { maps, marker, places, routes, core }
    })
    .catch((err) => {
      loading = null // allow a retry (e.g. after the connection comes back)
      throw err instanceof GoogleUnavailable ? err : new GoogleUnavailable('load', err?.message)
    })
  return loading
}

/** Turns a Places/Routes error into a GoogleUnavailable with a reason. */
function classify(err) {
  if (err instanceof GoogleUnavailable) return err
  const text = `${err?.code || ''} ${err?.name || ''} ${err?.message || ''}`
  if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|quota|429/i.test(text)) return new GoogleUnavailable('quota')
  if (/REQUEST_DENIED|PERMISSION_DENIED|API_KEY|403|not authorized|not allowed/i.test(text)) return new GoogleUnavailable('denied')
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return new GoogleUnavailable('offline')
  return new GoogleUnavailable('error', err?.message)
}

async function guarded(fn) {
  const sim = simulated()
  if (sim === 'quota') throw new GoogleUnavailable('quota')
  if (sim === 'offline') throw new GoogleUnavailable('offline')
  try {
    return await withTimeout(fn())
  } catch (err) {
    throw classify(err)
  }
}

// ── Places API (New) ──
// Only the fields the cards show (each extra field can cost more on a paid key)
const CLINIC_FIELDS = ['id', 'displayName', 'location', 'formattedAddress', 'nationalPhoneNumber',
  'regularOpeningHours', 'rating', 'userRatingCount', 'googleMapsURI', 'primaryType', 'businessStatus']

const PAKISTAN_BOUNDS = { south: 23.5, west: 60.8, north: 37.2, east: 77.9 }

/** Today's opening hours line, e.g. "Monday: 10:00 AM – 10:00 PM" -> "10:00 AM – 10:00 PM". */
function todaysHours(hours) {
  const lines = hours?.weekdayDescriptions
  if (!lines?.length) return { text: '', open24h: false }
  const jsDay = new Date().getDay() // 0 = Sunday; Google's list starts on Monday
  const line = lines[(jsDay + 6) % 7] || ''
  const text = line.replace(/^[^:]+:\s*/, '')
  return { text: text ? `Today: ${text}` : '', open24h: /open 24 hours/i.test(lines.join(' ')) && lines.every((l) => /24 hours/i.test(l)) }
}

/** Google Place -> the clinic shape the cards and maps use (marked google: true). */
function toClinic(place) {
  const hours = todaysHours(place.regularOpeningHours)
  return {
    id: `g:${place.id}`,
    google: true,
    placeId: place.id,
    name: place.displayName || 'Veterinary clinic',
    area: '',
    address: place.formattedAddress || '',
    city: '',
    phones: place.nationalPhoneNumber ? [place.nationalPhoneNumber] : [],
    timings: hours.text,
    open24h: hours.open24h,
    services: [],
    lat: place.location.lat(),
    lng: place.location.lng(),
    rating: place.rating ?? null,
    ratingCount: place.userRatingCount ?? 0,
    googleMapsUrl: place.googleMapsURI || `https://www.google.com/maps/search/?api=1&query=Google&query_place_id=${place.id}`,
    distanceKm: null,
  }
}

const keepVets = (places) => places
  .filter((p) => p.location && p.primaryType === 'veterinary_care' && p.businessStatus !== 'CLOSED_PERMANENTLY')
  .map(toClinic)

/** Vet clinics inside a rectangle { south, west, north, east } (up to 20, Google's relevance order). */
export function searchVetsInBounds(libs, bounds) {
  return guarded(async () => {
    const { places } = await libs.places.Place.searchByText({
      textQuery: 'veterinary clinic', includedType: 'veterinary_care', locationRestriction: bounds,
      maxResultCount: 20, fields: CLINIC_FIELDS, language: 'en', region: 'pk',
    })
    return keepVets(places)
  })
}

/** Vet clinics within radiusM of a point, nearest first (up to 20). */
export function searchVetsNearby(libs, center, radiusM = 5000) {
  return guarded(async () => {
    const { places } = await libs.places.Place.searchNearby({
      includedPrimaryTypes: ['veterinary_care'], rankPreference: 'DISTANCE', maxResultCount: 20,
      locationRestriction: { center, radius: Math.min(radiusM, 50000) }, fields: CLINIC_FIELDS, language: 'en', region: 'pk',
    })
    return keepVets(places)
  })
}

/** Area name -> { name, lat, lng } or null (Places text search; Geocoding needs billing). */
export function findArea(libs, text) {
  return guarded(async () => {
    const { places } = await libs.places.Place.searchByText({
      textQuery: text, locationRestriction: PAKISTAN_BOUNDS, maxResultCount: 1,
      fields: ['displayName', 'formattedAddress', 'location'], language: 'en', region: 'pk',
    })
    const p = places[0]
    return p ? { name: p.formattedAddress || p.displayName, lat: p.location.lat(), lng: p.location.lng() } : null
  })
}

/** Driving route -> { distanceMeters, durationSeconds, path: LatLng[] } (Routes API). */
export function computeDrivingRoute(libs, from, to) {
  return guarded(async () => {
    const { routes } = await libs.routes.Route.computeRoutes({
      origin: from, destination: to, travelMode: 'DRIVING', fields: ['path', 'distanceMeters', 'durationMillis'],
    })
    const r = routes?.[0]
    if (!r) throw new Error('NO_ROUTE')
    return { distanceMeters: r.distanceMeters, durationSeconds: Math.round((r.durationMillis || 0) / 1000), path: r.path }
  })
}

/** Plain-English note for the fallback banner. */
export function unavailableMessage(reason) {
  switch (reason) {
    case 'nokey': return 'Google Maps is not set up on this server, showing our clinic map.'
    case 'offline': return "Google Maps unavailable (you're offline), showing our clinic map."
    case 'quota': return 'Google Maps unavailable (daily limit reached), showing our clinic map.'
    case 'auth':
    case 'denied': return 'Google Maps unavailable (key not accepted for this site), showing our clinic map.'
    case 'timeout': return 'Google Maps unavailable (too slow to respond), showing our clinic map.'
    default: return 'Google Maps unavailable, showing our clinic map.'
  }
}
