/**
 * Colour maths for the theme engine (no dependencies, used in the browser and in tests).
 *  - hex <-> sRGB <-> OKLab / OKLCH (perceptual: changing L keeps the hue and looks even)
 *  - WCAG 2.x relative luminance and contrast ratio
 *  - ensureContrast(): nudges a colour's lightness until it is readable on given backgrounds
 */

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const rgbToHex = (rgb) => `#${rgb.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`

export const isHex = (s) => typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s)

const toLinear = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const fromLinear = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

// ── OKLab (Björn Ottosson) ──
function rgbToOklab([r, g, b]) {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)]
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const inGamut = (lin) => lin.every((c) => c >= -0.0005 && c <= 1.0005)

export function hexToOklch(hex) {
  const [L, a, b] = rgbToOklab(hexToRgb(hex))
  const C = Math.hypot(a, b)
  let H = (Math.atan2(b, a) * 180) / Math.PI
  if (H < 0) H += 360
  return { L, C, H }
}

/** OKLCH -> hex. Out-of-gamut colours keep L and H and lose chroma until they fit. */
export function oklchToHex({ L, C, H }) {
  L = clamp(L)
  const lab = (c) => [L, c * Math.cos((H * Math.PI) / 180), c * Math.sin((H * Math.PI) / 180)]
  let lin = oklabToLinear(lab(C))
  if (!inGamut(lin)) {
    let lo = 0
    let hi = C
    for (let i = 0; i < 20; i += 1) {
      const mid = (lo + hi) / 2
      if (inGamut(oklabToLinear(lab(mid)))) lo = mid; else hi = mid
    }
    lin = oklabToLinear(lab(lo))
  }
  return rgbToHex(lin.map((c) => fromLinear(clamp(c))))
}

/** Mix two colours in OKLab (t = 0 -> a, t = 1 -> b). */
export function mix(a, b, t) {
  const A = rgbToOklab(hexToRgb(a))
  const B = rgbToOklab(hexToRgb(b))
  const lin = oklabToLinear(A.map((v, i) => v + (B[i] - v) * t))
  return rgbToHex(lin.map((c) => fromLinear(clamp(c))))
}

// ── WCAG ──
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

export const minContrast = (fg, bgs) => Math.min(...bgs.map((bg) => contrast(fg, bg)))

/**
 * Smallest lightness change that makes `fg` reach `ratio` against every background.
 * direction: 'darker' | 'lighter' | 'auto' (auto = towards the side with more room).
 * Returns { color, adjusted, ratio }.
 */
export function ensureContrast(fg, bgs, ratio, direction = 'auto') {
  const start = minContrast(fg, bgs)
  if (start >= ratio) return { color: fg, adjusted: false, ratio: start }
  const lch = hexToOklch(fg)
  const bgL = bgs.reduce((s, bg) => s + hexToOklch(bg).L, 0) / bgs.length
  const dir = direction === 'auto' ? (bgL > 0.5 ? 'darker' : 'lighter') : direction
  let best = dir === 'darker' ? '#000000' : '#ffffff'
  // Binary search on L between the colour and black/white
  let lo = lch.L
  let hi = dir === 'darker' ? 0 : 1
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2
    const c = oklchToHex({ ...lch, L: mid })
    if (minContrast(c, bgs) >= ratio) { best = c; hi = mid } else lo = mid
  }
  return { color: best, adjusted: true, ratio: minContrast(best, bgs) }
}

/** White or near-black text, whichever is more readable on `bg`. */
export function readableOn(bg, dark = '#111111', light = '#ffffff') {
  return contrast(light, bg) >= contrast(dark, bg) ? light : dark
}
