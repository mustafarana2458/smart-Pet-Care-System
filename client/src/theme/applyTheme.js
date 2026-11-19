/**
 * Puts a built theme on the page (CSS variables on <html>) and remembers it in localStorage.
 * index.html reads the same localStorage entry before the app starts, so the saved colours
 * are there on the very first paint (no flash of the default theme), also on the landing and
 * sign-in pages.
 */
import { buildTokens, normalizeAppearance, toCssVars } from './palette.js'

export const STORAGE_KEY = 'spc-appearance'

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

let animTimer = null

/** result = buildTokens(...) output. animate = brief colour fade (skipped with reduced motion). */
export function applyTheme(result, appearance, { animate = false } = {}) {
  const root = document.documentElement
  const reduce = appearance.reduceMotion || prefersReducedMotion()
  if (animate && !reduce) {
    root.classList.add('theme-anim')
    clearTimeout(animTimer)
    animTimer = setTimeout(() => root.classList.remove('theme-anim'), 450)
  }
  for (const [k, v] of Object.entries(toCssVars(result.tokens))) root.style.setProperty(k, v)
  root.dataset.scheme = result.dark ? 'dark' : 'light'
  root.dataset.theme = result.theme
  root.dataset.fontSize = appearance.fontSize
  root.dataset.reduceMotion = reduce ? 'true' : 'false'
  // Browser UI colour on phones (address bar)
  let meta = document.querySelector('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.appendChild(meta)
  }
  meta.content = result.tokens.chrome
}

export function loadStoredAppearance() {
  try {
    return normalizeAppearance(JSON.parse(localStorage.getItem(STORAGE_KEY))?.appearance)
  } catch {
    return normalizeAppearance(null)
  }
}

/** Saves the settings plus the ready-made CSS variables that index.html applies at startup. */
export function storeAppearance(appearance) {
  try {
    const set = (theme) => {
      const r = buildTokens(appearance, theme)
      return { vars: toCssVars(r.tokens), dark: r.dark }
    }
    const sets = appearance.theme === 'system'
      ? { light: set('light'), dark: set('dark') }
      : { main: set(appearance.theme) }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ appearance, sets }))
  } catch { /* private mode / storage full: the theme still works for this visit */ }
}

/** Should the map and other JS animations be skipped? */
export const reduceMotionActive = () => document.documentElement.dataset.reduceMotion === 'true'
