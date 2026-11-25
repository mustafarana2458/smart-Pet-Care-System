/** Browser calls for pet profiles (backend: /api/pets). Photos are sent as multipart form data. */
import { http } from './http'

/**
 * Build the multipart body for create/update.
 * `values` are the form fields; `photo` is a File (new upload) or null;
 * `removePhoto` deletes the current photo when editing.
 */
export function toFormData(values, { photo, removePhoto } = {}) {
  const fd = new FormData()
  for (const [key, value] of Object.entries(values)) {
    fd.append(key, value === null || value === undefined ? '' : String(value))
  }
  if (photo) fd.append('photo', photo)
  if (removePhoto) fd.append('removePhoto', 'true')
  return fd
}

export const petsApi = {
  list: () => http.get('/pets'),
  get: (id) => http.get(`/pets/${id}`),
  create: (values, opts) => http.post('/pets', toFormData(values, opts)),
  update: (id, values, opts) => http.put(`/pets/${id}`, toFormData(values, opts)),
  remove: (id) => http.delete(`/pets/${id}`),
}

export const dashboardApi = {
  summary: () => http.get('/dashboard/summary'),
}
