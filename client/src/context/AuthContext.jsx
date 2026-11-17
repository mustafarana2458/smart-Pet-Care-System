/**
 * Holds the signed-in user for the whole app.
 * On load it asks the API who is signed in (the session lives in an httpOnly cookie,
 * so the browser code never sees the token itself).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // 'loading' until the first /me check finishes, then 'ready'
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    authApi
      .me()
      .then(({ user }) => { if (!cancelled) setUser(user) })
      .catch(() => { if (!cancelled) setUser(null) }) // 401 = simply not signed in
      .finally(() => { if (!cancelled) setStatus('ready') })
    return () => { cancelled = true }
  }, [])

  const login = useCallback(async (credentials) => {
    const { user } = await authApi.login(credentials)
    setUser(user)
    return user
  }, [])

  const register = useCallback(async (data) => {
    const { user } = await authApi.register(data)
    setUser(user)
    return user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null) // clear locally even if the request fails
    }
  }, [])

  const value = useMemo(
    () => ({ user, status, isAuthenticated: !!user, login, register, logout }),
    [user, status, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
