import { http } from './http'

export const clinicsApi = {
  /** { q, area, services: [], open24h, lat, lng } → { clinics, sortedBy } */
  list: ({ q, area, services = [], open24h, lat, lng } = {}) => {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (area) p.set('area', area)
    if (services.length) p.set('service', services.join(','))
    if (open24h) p.set('open24h', 'true')
    if (lat !== undefined && lng !== undefined) { p.set('lat', lat); p.set('lng', lng) }
    const s = p.toString()
    return http.get(`/clinics${s ? `?${s}` : ''}`)
  },
  areas: () => http.get('/clinics/areas'),
}
