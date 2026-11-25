/** Browser calls for sign-up, sign-in and sign-out (backend: /api/auth). The JWT lives in an httpOnly cookie. */
import { http } from './http'

export const authApi = {
  register: (data) => http.post('/auth/register', data),
  login: (data) => http.post('/auth/login', data),
  logout: () => http.post('/auth/logout'),
  me: () => http.get('/auth/me'),
}
