/**
 * Minimal fetch wrapper for talking to the Smart Pet Care API.
 * - Base URL from VITE_API_URL (defaults to "/api", proxied by Vite in development)
 * - Sends/receives the httpOnly auth cookie (credentials: 'include')
 * - Throws ApiError with the server's message and per-field errors
 */
const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

async function request(method, path, body) {
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and that the API is running.')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const fallback = res.status >= 500 ? 'The server had a problem. Please try again.' : 'Request failed.'
    throw new ApiError(res.status, data.message || fallback, data.errors || {})
  }
  return data
}

export const http = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body ?? {}),
  delete: (path) => request('DELETE', path),
}
