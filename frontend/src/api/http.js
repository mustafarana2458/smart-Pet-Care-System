/**
 * Minimal fetch wrapper for talking to the Smart Pet Care System API.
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
  // FormData (file uploads) is sent as multipart; the browser sets the boundary header itself.
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and that the API is running.')
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // 502/504 without a message come from the dev proxy: the API is not running (yet)
    const fallback = [502, 504].includes(res.status)
      ? 'The server is not answering yet. If the app was just started, wait a few seconds and try again.'
      : res.status >= 500 ? 'The server had a problem. Please try again.' : 'Request failed.'
    throw new ApiError(res.status, data.message || fallback, data.errors || {})
  }
  return data
}

/**
 * Turn a file URL returned by the API (e.g. "/api/uploads/pets/x.jpg") into one the browser
 * can load. Relative URLs work as-is when the API is same-origin (dev proxy); if VITE_API_URL
 * points to another domain, the API's origin is prefixed.
 */
export function assetUrl(url) {
  if (!url) return null
  if (/^https?:\/\//i.test(url) || !/^https?:\/\//i.test(BASE_URL)) return url
  return new URL(url, BASE_URL).toString()
}

export const http = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body ?? {}),
  delete: (path) => request('DELETE', path),
}
