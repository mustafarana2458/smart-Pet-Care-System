/**
 * Browser calls for sign-up, sign-in, sign-out and email verification (backend: /api/auth).
 * The JWT lives in an httpOnly cookie.
 * Sign-in and sign-up quietly repeat for a few seconds if the API is still starting
 * (see retry.js), so the first attempt after a restart works.
 */
import { http } from './http'
import { withStartupRetry } from './retry'

export const authApi = {
  register: (data, opts) => withStartupRetry(() => http.post('/auth/register', data), opts),
  login: (data, opts) => withStartupRetry(() => http.post('/auth/login', data), opts),
  logout: () => http.post('/auth/logout'),
  me: () => http.get('/auth/me'),
  verifyEmail: (token) => http.post('/auth/verify-email', { token }),
  resendVerification: () => http.post('/auth/verify-email/resend'),
}
