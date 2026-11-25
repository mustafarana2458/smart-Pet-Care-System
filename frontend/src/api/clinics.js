/** Browser calls for our own vet clinic list (backend: /api/clinics). Google results are loaded separately in the browser. */
import { http } from './http'

export const clinicsApi = {
  /** { q, city, area, services: [], open24h, lat, lng, radiusKm } → { clinics, sortedBy } */
  list: ({ q, city, area, services = [], open24h, lat, lng, radiusKm } = {}) => {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (city) p.set('city', city)
    if (area) p.set('area', area)
    if (services.length) p.set('service', services.join(','))
    if (open24h) p.set('open24h', 'true')
    if (lat !== undefined && lng !== undefined) { p.set('lat', lat); p.set('lng', lng) }
    if (radiusKm) p.set('radiusKm', radiusKm)
    const s = p.toString()
    return http.get(`/clinics${s ? `?${s}` : ''}`)
  },
  /** Areas of one city (or all) → { areas } */
  areas: (city) => http.get(`/clinics/areas${city ? `?city=${encodeURIComponent(city)}` : ''}`),
  /** → { cities: [{ city, count, major, lat, lng }], total } */
  cities: () => http.get('/clinics/cities'),
}
