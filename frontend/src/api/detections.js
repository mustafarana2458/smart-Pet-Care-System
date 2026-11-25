/**
 * Browser calls for AI breed detection (backend: /api/detections).
 * The backend forwards the photo to the AI model service and stores the result.
 */
import { http } from './http'
import { toFormData } from './pets'

export const detectionsApi = {
  /** 'ready' | 'loading' | 'error' | 'offline' */
  status: () => http.get('/detections/status'),
  detect: (file) => {
    const fd = new FormData()
    fd.append('image', file)
    return http.post('/detections', fd)
  },
  list: (page = 1, limit = 12) => http.get(`/detections?page=${page}&limit=${limit}`),
  remove: (id) => http.delete(`/detections/${id}`),
  applyToPet: (id, petId) => http.post(`/detections/${id}/apply`, { petId }),
  createPet: (id, values, opts) => http.post(`/detections/${id}/create-pet`, toFormData(values, opts)),
}
