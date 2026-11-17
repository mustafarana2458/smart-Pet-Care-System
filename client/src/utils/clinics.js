/** Vet Locator helpers. */

export const LAHORE_CENTER = { lat: 31.5204, lng: 74.3587 }

/** Filter chips. "24/7 Emergency" = emergency service AND open 24 hours. */
export const SERVICE_FILTERS = [
  { id: 'emergency24', label: '🚨 24/7 Emergency', services: ['emergency'], open24h: true },
  { id: 'surgery', label: 'Surgery', services: ['surgery'] },
  { id: 'vaccination', label: 'Vaccination', services: ['vaccination'] },
  { id: 'grooming', label: 'Grooming', services: ['grooming'] },
  { id: 'boarding', label: 'Boarding', services: ['boarding'] },
  { id: 'laboratory', label: 'Lab', services: ['laboratory'] },
  { id: 'xray_ultrasound', label: 'X-ray / Ultrasound', services: ['xray_ultrasound'] },
]

export const SERVICE_LABEL = {
  emergency: 'Emergency',
  surgery: 'Surgery',
  vaccination: 'Vaccination',
  grooming: 'Grooming',
  boarding: 'Boarding',
  laboratory: 'Lab',
  xray_ultrasound: 'X-ray / Ultrasound',
}

/** Great-circle distance in km (used only to check whether the user is near Lahore). */
export function distanceKm(a, b) {
  const R = 6371.0088
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Google Maps directions to the clinic (opens the app on phones; no API key needed). */
export const directionsUrl = (c) => `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`

/** "tel:" link: keep only + and digits. */
export const telHref = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`

/** Human-readable geolocation errors. */
export function geolocationErrorMessage(err) {
  if (!window.isSecureContext) {
    return 'Your browser only allows location on secure (https) pages. You can still search by name or area.'
  }
  switch (err?.code) {
    case 1: return 'Location permission was denied. You can still search by name or area, or allow location in your browser settings.'
    case 2: return 'Your location could not be determined. You can still search by name or area.'
    case 3: return 'Finding your location took too long. Please try again, or search by name or area.'
    default: return 'Location is not available in this browser. You can still search by name or area.'
  }
}
