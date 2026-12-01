/**
 * Holds the signed-in user for the whole app.
 * On load it asks the API who is signed in (the session lives in an httpOnly cookie,
 * so the browser code never sees the token itself).
 *
 * Only a 401 answer means "signed out". If the API is still starting (502/503/504 or no
 * connection, e.g. right after START.bat), the check is repeated for up to a minute while
 * the loader says "Connecting to the server…", so a signed-in user is not sent to the
 * sign-in page by mistake.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/auth'
import { withStartupRetry } from '../api/retry'

const AuthContext = createContext(null)
const SESSION_CHECK_MAX_WAIT_MS = 60_000

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // 'loading' until the first /me check finishes, then 'ready'
  const [status, setStatus] = useState('loading')
  // true while waiting for an API that is still starting
  const [connecting, setConnecting] = useState(false)

  const accept = useCallback((data) => {
    setUser(data.user)
    return data.user
  }, [])

  useEffect(() => {
    let cancelled = false
    withStartupRetry(authApi.me, {
      maxWaitMs: SESSION_CHECK_MAX_WAIT_MS,
      onRetry: () => { if (!cancelled) setConnecting(true) },
    })
      .then((data) => { if (!cancelled) accept(data) })
      .catch(() => { if (!cancelled) setUser(null) }) // 401 = simply not signed in
      .finally(() => { if (!cancelled) { setConnecting(false); setStatus('ready') } })
    return () => { cancelled = true }
  }, [accept])

  const login = useCallback(async (credentials, opts) => accept(await authApi.login(credentials, opts)), [accept])
  const register = useCallback(async (data, opts) => accept(await authApi.register(data, opts)), [accept])


  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null) // clear locally even if the request fails
    }
  }, [])

  const value = useMemo(
    () => ({ user, status, connecting, isAuthenticated: !!user, login, register, logout }),
    [user, status, connecting, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
