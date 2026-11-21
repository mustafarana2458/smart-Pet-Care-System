/**
 * Google Map mode: combines our own clinics with the clinics Google Places returns for the
 * current view, without showing the same clinic twice.
 *
 * Nothing here is stored: Google results live only in page state while the Google map shows
 * them (Google's terms do not allow caching Places content).
 *
 * Duplicate rule (tuned on real Lahore/Karachi data, where many clinics share one market):
 *   a Google place is the same clinic as one of ours when it is
 *     - within 30 m (practically the same door), or
 *     - within 150 m and the names are similar, or
 *     - within 1 km and the names clearly match.
 *   Distance alone is not enough: several different clinics often sit within 150 m.
 * When a clinic is in both, our entry is kept (it may be verified and carries our notes).
 *
 * Plain JavaScript without browser APIs, so it is unit-tested with `node --test`.
 */

// Words that say nothing about WHICH clinic it is
const STOP_WORDS = new Set([
  'veterinary', 'vet', 'vets', 'clinic', 'clinics', 'hospital', 'pet', 'pets', 'animal', 'animals',
  'care', 'center', 'centre', 'the', 'and', 'of', 'dr', 'doctor', 'services', 'surgery', 'pvt', 'ltd',
])

export function nameTokens(name) {
  return new Set(
    String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ')
      .split(/\s+/).filter((t) => t.length > 2 && !STOP_WORDS.has(t)),
  )
}

/** Share of the shorter name's distinctive words that also appear in the other name (0..1). */
export function nameSimilarity(a, b) {
  const A = nameTokens(a)
  const B = nameTokens(b)
  if (!A.size || !B.size) return 0
  let common = 0
  for (const t of A) if (B.has(t)) common += 1
  return common / Math.min(A.size, B.size)
}

/** Great-circle distance in metres. */
export function distanceMeters(a, b) {
  const R = 6371008.8
  const toRad = (d) => (d * Math.PI) / 180
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function isSameClinic(google, ours) {
  const d = distanceMeters(google, ours)
  if (d <= 30) return true
  if (d > 1000) return false
  const sim = nameSimilarity(google.name, ours.name)
  return (d <= 150 && sim >= 0.5) || sim >= 0.8
}

/** Google results that are not already in our list. */
export function withoutDuplicates(googleClinics, ourClinics) {
  return googleClinics.filter((g) => !ourClinics.some((o) => isSameClinic(g, o)))
}

/**
 * Our clinics + new Google clinics as one list.
 * With a reference point (the user's position or a searched area) everything is sorted by
 * distance; otherwise our clinics keep the server's order and Google's follow in Google's order.
 */
export function mergeClinics(ourClinics, googleClinics, origin) {
  const extra = withoutDuplicates(googleClinics, ourClinics)
  if (!origin) return [...ourClinics, ...extra]
  const km = (c) => Math.round(distanceMeters(origin, c) / 100) / 10
  return [...ourClinics, ...extra]
    .map((c) => ({ ...c, distanceKm: c.distanceKm ?? km(c) }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
}

/** Plain-text filter for Google results (our clinics are filtered by the server). */
export function matchesQuery(clinic, q) {
  if (!q) return true
  const needle = q.toLowerCase()
  return [clinic.name, clinic.address].some((s) => String(s || '').toLowerCase().includes(needle))
}
