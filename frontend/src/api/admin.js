/** Browser calls for the Admin Panel (backend: /api/admin, admins only; others get 403). */
import { http } from './http'

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString()
  return s ? `?${s}` : ''
}

export const adminApi = {
  overview: () => http.get('/admin/overview'),

  users: (params = {}) => http.get(`/admin/users${qs(params)}`),
  user: (id) => http.get(`/admin/users/${id}`),
  deleteUser: (id) => http.delete(`/admin/users/${id}`),

  breeds: (params = {}) => http.get(`/admin/breeds${qs(params)}`),
  breed: (slug) => http.get(`/admin/breeds/${slug}`),
  saveBreed: (slug, data) => http.put(`/admin/breeds/${slug}`, data),
  deleteBreed: (slug) => http.delete(`/admin/breeds/${slug}`),

  healthGuides: (params = {}) => http.get(`/admin/health-guides${qs(params)}`),
  healthGuide: (slug) => http.get(`/admin/health-guides/${slug}`),
  saveHealthGuide: (slug, data) => http.put(`/admin/health-guides/${slug}`, data),
  deleteHealthGuide: (slug) => http.delete(`/admin/health-guides/${slug}`),

  dietRules: () => http.get('/admin/diet-rules'),
  saveDietRules: (rules, note) => http.put('/admin/diet-rules', { rules, note }),
  restoreDietRules: (version) => http.post('/admin/diet-rules/restore', { version }),
}
