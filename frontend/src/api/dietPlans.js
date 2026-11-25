/** Browser calls for diet plans (backend: /api/diet-plans). */
import { http } from './http'

export const dietPlansApi = {
  create: (data) => http.post('/diet-plans', data),
  list: (petId) => http.get(`/diet-plans${petId ? `?petId=${petId}` : ''}`),
  latest: (petId) => http.get(`/diet-plans/latest?petId=${petId}`),
  get: (id) => http.get(`/diet-plans/${id}`),
  remove: (id) => http.delete(`/diet-plans/${id}`),
}
