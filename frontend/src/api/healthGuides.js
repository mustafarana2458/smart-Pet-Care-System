/** Browser calls for the health guide (backend: /api/health-guides). */
import { http } from './http'

/** Build a query string, skipping empty values. */
const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null))
  return s.toString() ? `?${s}` : ''
}

export const healthApi = {
  list: ({ species, category, q, slugs } = {}) =>
    http.get(`/health-guides${qs({ species, category, q, slugs: slugs?.join(',') })}`),
  categories: (species) => http.get(`/health-guides/categories${qs({ species })}`),
  get: (slug) => http.get(`/health-guides/${encodeURIComponent(slug)}`),
}
