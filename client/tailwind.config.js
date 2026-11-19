/**
 * Colours come from CSS variables set by the theme engine (src/theme), so every Tailwind
 * colour class follows the user's Appearance settings without a reload.
 *
 * The old names are kept so existing classes keep working:
 *   dark = accent, mid = accent hover, sage = accent icon, parchment = card surface,
 *   cream-light / cream / cream-dark = surface-2 / -3 / -4, page = page background,
 *   chrome = sidebar + top bar.
 * A few names mean something different as TEXT than as a background:
 *   text-dark = accent shade that is readable on backgrounds, text-mid = its softer
 *   variant, text-cream = text on accent buttons (white / near-black / cream).
 * Status colours (red, amber, green, blue, orange, yellow, purple): background and border
 * shades 50–400 and text shades 500–900 are themed (dark-tinted in dark themes);
 * solid backgrounds 500–900 (e.g. bg-red-600 buttons) stay as they are.
 */
import { STATUS, STATUS_HUES, BG_SHADES, TEXT_SHADES } from './src/theme/statusPalette.js'

const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`

const statusColors = Object.fromEntries(STATUS_HUES.map((hue) => [hue, {
  ...STATUS[hue],
  ...Object.fromEntries(BG_SHADES.map((s) => [s, v(`s-${hue}-${s}`)])),
}]))
const statusText = Object.fromEntries(STATUS_HUES.map((hue) => [hue,
  Object.fromEntries(TEXT_SHADES.map((s) => [s, v(`st-${hue}-${s}`)])),
]))

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dark: v('accent'),
        mid: v('accent-hover'),
        sage: v('accent-icon'),
        cream: v('surface-3'),
        'cream-light': v('surface-2'),
        'cream-dark': v('surface-4'),
        parchment: v('surface'),
        page: v('page'),
        chrome: v('chrome'),
        'text-main': v('text'),
        'text-soft': v('text-soft'),
        'text-muted': v('text-muted'),
        border: v('border'),
        tint: {
          blue: v('tint-blue'), green: v('tint-green'), orange: v('tint-orange'),
          purple: v('tint-purple'), pink: v('tint-pink'), red: v('tint-red'),
        },
        ...statusColors,
      },
      textColor: {
        dark: v('accent-text'),
        mid: v('accent-text-2'),
        cream: v('on-accent'),
        ...statusText,
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body:    ['"DM Sans"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 16px rgb(var(--c-shadow) / 0.10)',
        lg:   '0 8px 40px rgb(var(--c-shadow) / 0.16)',
      },
      borderRadius: {
        xl2: '1rem',
        xl3: '1.25rem',
      },
    },
  },
  plugins: [],
}
