import { http } from './http'

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null))
  return s.toString() ? `?${s}` : ''
}

export const breedsApi = {
  list: ({ species, q } = {}) => http.get(`/breeds${qs({ species, q })}`),
  get: (slug) => http.get(`/breeds/${encodeURIComponent(slug)}`),
  /** → { profile, mixedProfile } */
  match: ({ name, species, lowConfidence }) =>
    http.get(`/breeds/match${qs({ name, species, lowConfidence: lowConfidence ? 'true' : undefined })}`),
}
