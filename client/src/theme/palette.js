/**
 * Theme engine: turns the user's appearance settings into a full set of colour tokens.
 *
 *   appearance = { accent: '#rrggbb', theme, tintEnabled, tint (0–100), fontSize, reduceMotion }
 *   theme      = 'light' | 'dark' | 'darker' | 'accent-dark' | 'accent-light' | 'system'
 *
 * Every token pair that carries text is checked against WCAG AA (4.5:1 for text, 3:1 for
 * icons). If the accent itself is unreadable as text, a darker/lighter shade of it is used
 * for text (the accent keeps its exact colour on buttons) and the change is reported.
 */
import { contrast, ensureContrast, hexToOklch, isHex, mix, oklchToHex, readableOn } from './color.js'
import { STATUS, STATUS_HUES, BG_SHADES, TEXT_SHADES } from './statusPalette.js'

export const ACCENTS = [
  { id: 'warm-brown', name: 'Warm Brown', hex: '#622b14' },
  { id: 'teal', name: 'Teal', hex: '#14b8a6' },
  { id: 'pink', name: 'Pink', hex: '#ec4899' },
  { id: 'lavender', name: 'Lavender', hex: '#a78bfa' },
  { id: 'sky', name: 'Sky blue', hex: '#38bdf8' },
  { id: 'peach', name: 'Peach', hex: '#fdba74' },
  { id: 'mint', name: 'Mint', hex: '#6ee7b7' },
  { id: 'coral', name: 'Coral', hex: '#fb7185' },
  { id: 'amber', name: 'Amber', hex: '#f59e0b' },
]

export const THEMES = [
  { id: 'light', name: 'Light', dark: false },
  { id: 'dark', name: 'Dark', dark: true },
  { id: 'darker', name: 'Darker', dark: true, note: 'Pure black' },
  { id: 'accent-dark', name: 'Accent dark', dark: true },
  { id: 'accent-light', name: 'Accent light', dark: false },
  { id: 'system', name: 'System', note: 'Follows your device' },
]

export const DEFAULT_APPEARANCE = Object.freeze({
  accent: '#622b14',
  theme: 'accent-light',
  tintEnabled: true,
  tint: 50,
  fontSize: 'normal',
  reduceMotion: false,
})

export const FONT_SIZES = { small: 14, normal: 16, large: 18 }

/** Checks and fills in a stored appearance object (unknown values fall back to the default). */
export function normalizeAppearance(a) {
  const d = DEFAULT_APPEARANCE
  if (!a || typeof a !== 'object') return { ...d }
  return {
    accent: isHex(a.accent) ? a.accent.toLowerCase() : d.accent,
    theme: THEMES.some((t) => t.id === a.theme) ? a.theme : d.theme,
    tintEnabled: typeof a.tintEnabled === 'boolean' ? a.tintEnabled : d.tintEnabled,
    tint: Number.isFinite(a.tint) ? Math.round(Math.min(100, Math.max(0, a.tint))) : d.tint,
    fontSize: FONT_SIZES[a.fontSize] ? a.fontSize : d.fontSize,
    reduceMotion: typeof a.reduceMotion === 'boolean' ? a.reduceMotion : d.reduceMotion,
  }
}

/** 'system' -> 'light' | 'dark' using the device setting. */
export const resolveTheme = (theme, systemDark) => (theme === 'system' ? (systemDark ? 'dark' : 'light') : theme)
export const isDarkTheme = (theme) => THEMES.find((t) => t.id === theme)?.dark === true

// Today's look (Warm Brown, accent light, default tint): kept exactly, apart from shades
// that fail WCAG AA, which the readability step below darkens slightly.
const CLASSIC = {
  page: '#f0e8d0', chrome: '#fefcf5', surface: '#fefcf5', 'surface-2': '#f5eed8', 'surface-3': '#e4d6a9',
  'surface-4': '#d4c48a', border: '#d9c99a', text: '#2c1a0e', 'text-soft': '#6b4c30', 'text-muted': '#9b836a',
  accent: '#622b14', 'accent-hover': '#995f2f', 'on-accent': '#e4d6a9', 'accent-text': '#622b14',
  'accent-text-2': '#995f2f', 'accent-icon': '#978f66', shadow: '#622b14',
}

// Background lightness (OKLCH L) and base chroma per theme; the accent themes take the
// accent's hue, the neutral ones are grey until the tint slider adds the accent.
const BASES = {
  light: { page: [0.965, 0], chrome: [0.997, 0], surface: [0.997, 0], 'surface-2': [0.972, 0], 'surface-3': [0.92, 0], 'surface-4': [0.87, 0], border: [0.88, 0] },
  'accent-light': { page: [0.935, 0.03], chrome: [0.99, 0.01], surface: [0.99, 0.01], 'surface-2': [0.962, 0.02], 'surface-3': [0.9, 0.045], 'surface-4': [0.85, 0.06], border: [0.86, 0.045] },
  dark: { page: [0.17, 0], chrome: [0.2, 0], surface: [0.215, 0], 'surface-2': [0.25, 0], 'surface-3': [0.3, 0], 'surface-4': [0.35, 0], border: [0.33, 0] },
  darker: { page: [0, 0], chrome: [0.11, 0], surface: [0.145, 0], 'surface-2': [0.18, 0], 'surface-3': [0.23, 0], 'surface-4': [0.28, 0], border: [0.26, 0] },
  'accent-dark': { page: [0.185, 0.03], chrome: [0.215, 0.035], surface: [0.23, 0.03], 'surface-2': [0.265, 0.035], 'surface-3': [0.315, 0.045], 'surface-4': [0.365, 0.05], border: [0.36, 0.045] },
}
// How strongly the tint slider pulls each background towards the accent (chroma share at 100%)
const TINT_WEIGHT = { page: 0.35, chrome: 0.22, surface: 0.14, 'surface-2': 0.22, 'surface-3': 0.32, 'surface-4': 0.38, border: 0.32 }
const SURFACES = Object.keys(TINT_WEIGHT)

// Decorative pastel backgrounds (icon tiles, stat cards): fixed hues, light or dark
const TINT_HUES = { blue: 255, green: 150, orange: 70, purple: 315, pink: 350, red: 25 }
const TINT_LIGHT = { blue: '#e8f0fd', green: '#e8f5e9', orange: '#fff3e0', purple: '#f3e5f5', pink: '#fce7f3', red: '#ffe4e4' }

function buildSurfaces(theme, accent, tint) {
  const acc = hexToOklch(accent)
  const accChroma = Math.min(acc.C, 0.2)
  const out = {}
  for (const name of SURFACES) {
    const [L, baseC] = BASES[theme][name]
    // Only the accent's hue and colourfulness are mixed in, never its lightness, so text
    // contrast stays stable while the slider moves.
    const C = Math.min(baseC * (accChroma > 0.02 ? 1 : 0) + accChroma * TINT_WEIGHT[name] * tint, L < 0.05 ? 0.02 : 0.12)
    out[name] = L === 0 && C < 0.005 ? '#000000' : oklchToHex({ L, C, H: acc.H })
  }
  return out
}

/**
 * Builds every colour token for one concrete theme (not 'system').
 * Returns { tokens: { name: '#hex' }, checks: [...], notes: { accentText, onAccent } }.
 */
export function buildTokens(appearanceIn, themeIn) {
  const a = normalizeAppearance(appearanceIn)
  const theme = themeIn || resolveTheme(a.theme, false)
  const dark = isDarkTheme(theme)
  const tint = a.tintEnabled ? a.tint / 100 : 0
  const accent = a.accent
  const isClassic = accent === DEFAULT_APPEARANCE.accent && theme === 'accent-light' && a.tintEnabled && a.tint === DEFAULT_APPEARANCE.tint

  let t
  if (isClassic) {
    t = { ...CLASSIC }
  } else {
    const s = buildSurfaces(theme, accent, tint)
    const acc = hexToOklch(accent)
    const textHue = { H: acc.H, C: theme.startsWith('accent') ? 0.025 : Math.min(acc.C, 0.2) * 0.08 * tint }
    const text = (L) => oklchToHex({ L, ...textHue })
    t = {
      ...s,
      text: dark ? text(0.96) : text(0.22),
      'text-soft': dark ? text(0.82) : text(0.42),
      'text-muted': dark ? text(0.7) : text(0.53),
      accent,
      shadow: dark ? '#000000' : oklchToHex({ L: 0.3, C: Math.min(acc.C, 0.08), H: acc.H }),
    }
    // Text on the accent: white or near-black, whichever reads better
    t['on-accent'] = readableOn(accent, dark ? '#0b0b0b' : '#111111')
    const onWhite = t['on-accent'] === '#ffffff'
    t['accent-hover'] = oklchToHex({ ...acc, L: acc.L + (onWhite ? -0.07 : 0.07) })
    t['accent-text'] = accent
    t['accent-text-2'] = oklchToHex({ ...acc, L: acc.L + (dark ? 0.08 : 0.1), C: acc.C * 0.85 })
    t['accent-icon'] = oklchToHex({ ...acc, C: acc.C * 0.5 })
  }

  // ── Readability (WCAG AA) ──
  const textBgs = [t.page, t.chrome, t.surface, t['surface-2'], t['surface-3']]
  const cardBgs = [t.page, t.chrome, t.surface, t['surface-2']]
  const dir = dark ? 'lighter' : 'darker'
  const fix = (name, bgs, ratio) => {
    const r = ensureContrast(t[name], bgs, ratio, dir)
    const before = t[name]
    t[name] = r.color
    return { before, adjusted: r.adjusted }
  }
  fix('text', textBgs, 4.5)
  fix('text-soft', textBgs, 4.5)
  fix('text-muted', cardBgs, 4.5)
  const accentText = fix('accent-text', textBgs, 4.5)
  fix('accent-text-2', cardBgs, 4.5)
  fix('accent-icon', cardBgs, 3)
  // Text on accent buttons, also when hovered
  if (contrast(t['on-accent'], t.accent) < 4.5) t['on-accent'] = readableOn(t.accent)
  const hoverFix = ensureContrast(t['accent-hover'], [t['on-accent']], 4.5, t['on-accent'] === '#ffffff' || hexToOklch(t['on-accent']).L > 0.6 ? 'darker' : 'lighter')
  t['accent-hover'] = hoverFix.color

  // Decorative tints and status (warning / error / success) colours
  for (const [name, H] of Object.entries(TINT_HUES)) {
    t[`tint-${name}`] = dark ? oklchToHex({ L: 0.3, C: 0.05, H }) : TINT_LIGHT[name]
  }
  Object.assign(t, statusTokens(dark))

  return {
    theme,
    dark,
    tokens: t,
    notes: {
      onAccent: { color: t['on-accent'], ratio: contrast(t['on-accent'], t.accent) },
      accentText: { color: t['accent-text'], adjusted: accentText.adjusted, ratio: Math.min(...textBgs.map((bg) => contrast(t['accent-text'], bg))) },
    },
    checks: contrastChecks(t),
  }
}

/** Light: Tailwind's own palette. Dark: deep tinted backgrounds with light text. */
export function statusTokens(dark) {
  const out = {}
  for (const hue of STATUS_HUES) {
    const p = STATUS[hue]
    const H = hexToOklch(p[600]).H
    const darkBg = { 50: [0.27, 0.05], 100: [0.31, 0.06], 200: [0.42, 0.08], 300: [0.5, 0.1], 400: [0.58, 0.12] }
    const darkText = { 500: p[400], 600: p[300], 700: p[300], 800: p[200], 900: p[100] }
    for (const s of BG_SHADES) out[`s-${hue}-${s}`] = dark ? oklchToHex({ L: darkBg[s][0], C: darkBg[s][1], H }) : p[s]
    for (const s of TEXT_SHADES) out[`st-${hue}-${s}`] = dark ? darkText[s] : p[s]
  }
  return out
}

/** The pairs shown on the Settings page and checked by the tests. */
export function contrastChecks(t) {
  const pair = (label, fg, bg, min) => ({ label, fg, bg, ratio: contrast(t[fg], t[bg]), min })
  return [
    pair('Text on page', 'text', 'page', 4.5),
    pair('Text on cards', 'text', 'surface', 4.5),
    pair('Text on sidebar / top bar', 'text', 'chrome', 4.5),
    pair('Secondary text on cards', 'text-muted', 'surface', 4.5),
    pair('Accent text on cards', 'accent-text', 'surface', 4.5),
    pair('Accent text on page', 'accent-text', 'page', 4.5),
    pair('Button text on accent', 'on-accent', 'accent', 4.5),
    pair('Button text on hover', 'on-accent', 'accent-hover', 4.5),
  ]
}

/** Map colours for the Vet Locator's vector map, from the same tokens. */
export function mapColors({ tokens: t, dark }) {
  return {
    land: t.page,
    residential: mix(t.page, t['surface-2'], 0.5),
    green: mix(t.page, dark ? '#2f4a2a' : '#c9d6a3', 0.6),
    greenDark: mix(t.page, dark ? '#3c5a35' : '#b4c48a', 0.7),
    water: mix(t.page, dark ? '#24435a' : '#a9c4cf', 0.75),
    waterLine: mix(t.page, dark ? '#2f5570' : '#95b6c2', 0.8),
    building: t['surface-3'],
    buildingLine: t['surface-4'],
    extrusion: t['surface-4'],
    extrusionLow: t['surface-3'],
    extrusionHigh: mix(t['surface-4'], t['accent-icon'], 0.35),
    roadMinor: dark ? t['surface-2'] : t.surface,
    roadMajor: dark ? t['surface-3'] : mix(t.surface, t['surface-2'], 0.5),
    roadCasing: t.border,
    motorway: mix(dark ? t['surface-3'] : t.surface, t.accent, 0.3),
    motorwayCasing: t['accent-icon'],
    rail: t.border,
    boundary: t['text-muted'],
    label: t.text,
    labelSoft: t['text-soft'],
    labelMuted: t['text-muted'],
    waterLabel: dark ? '#9cc2d4' : '#4d6f7a',
    halo: dark ? t.page : t.surface,
    sky: t['surface-2'],
    horizon: t['surface-3'],
  }
}

export const hexToChannels = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

/** Tokens -> CSS custom properties ("r g b" channels so Tailwind can add opacity). */
export const toCssVars = (tokens) => Object.fromEntries(Object.entries(tokens).map(([k, v]) => [`--c-${k}`, hexToChannels(v)]))
