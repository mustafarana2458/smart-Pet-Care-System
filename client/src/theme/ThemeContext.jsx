/**
 * Appearance settings for the whole app.
 *  - Applies the theme instantly (CSS variables) and keeps it in localStorage.
 *  - Signed in: the account's saved settings replace this device's on sign-in, and every
 *    change is saved to the account (PATCH /api/auth/me/preferences, debounced).
 *  - "System" follows the device's light/dark setting live.
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { http } from '../api/http'
import { DEFAULT_APPEARANCE, buildTokens, normalizeAppearance, resolveTheme } from './palette'
import { applyTheme, loadStoredAppearance, storeAppearance } from './applyTheme'

const ThemeContext = createContext(null)
const SAVE_DELAY_MS = 700

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia?.(query).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return undefined
    const on = () => setMatches(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return matches
}

export function ThemeProvider({ children }) {
  const { user } = useAuth()
  const [appearance, setAppearance] = useState(loadStoredAppearance)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const theme = resolveTheme(appearance.theme, systemDark)
  const result = useMemo(() => buildTokens(appearance, theme), [appearance, theme])

  // Apply before paint; fade only for changes after the first render
  const firstApply = useRef(true)
  useLayoutEffect(() => {
    applyTheme(result, appearance, { animate: !firstApply.current })
    firstApply.current = false
  }, [result, appearance])

  useEffect(() => { storeAppearance(appearance) }, [appearance])

  // On sign-in the account's saved settings win (if it has any)
  const syncedUser = useRef(null)
  useEffect(() => {
    if (!user) { syncedUser.current = null; return }
    if (syncedUser.current === user.id) return
    syncedUser.current = user.id
    const saved = user.preferences?.appearance
    if (saved) setAppearance(normalizeAppearance(saved))
  }, [user])

  // Save changes made on the Settings page to the account
  const [saveState, setSaveState] = useState('idle') // idle | saving | saved | error
  const dirty = useRef(false)
  useEffect(() => {
    if (!dirty.current || !user) return undefined
    setSaveState('saving')
    const t = setTimeout(async () => {
      try {
        await http.patch('/auth/me/preferences', { appearance })
        dirty.current = false
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }, SAVE_DELAY_MS)
    return () => clearTimeout(t)
  }, [appearance, user])

  const update = useCallback((patch) => {
    dirty.current = true
    setAppearance((prev) => normalizeAppearance({ ...prev, ...patch }))
  }, [])

  const reset = useCallback(() => {
    dirty.current = true
    setAppearance({ ...DEFAULT_APPEARANCE })
  }, [])

  /** Tokens for another theme with the current accent/tint (theme preview cards). */
  const preview = useCallback((themeId) => buildTokens(appearance, resolveTheme(themeId, systemDark)), [appearance, systemDark])

  const value = useMemo(() => ({ appearance, update, reset, result, preview, saveState, signedIn: !!user }),
    [appearance, update, reset, result, preview, saveState, user])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}
