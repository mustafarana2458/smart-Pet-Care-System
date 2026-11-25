// node --test (from frontend/: npm test). Checks WCAG AA for every theme the Settings page can produce.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ACCENTS, THEMES, DEFAULT_APPEARANCE, buildTokens, normalizeAppearance, statusTokens } from './palette.js'
import { contrast, oklchToHex } from './color.js'
import { STATUS_HUES } from './statusPalette.js'

const concreteThemes = THEMES.filter((t) => t.id !== 'system').map((t) => t.id)

// The preset accents plus 60 generated ones (pale, mid, dark, grey, very saturated)
const accents = [...ACCENTS.map((a) => a.hex)]
for (let h = 0; h < 360; h += 30) for (const [L, C] of [[0.95, 0.04], [0.75, 0.15], [0.55, 0.2], [0.3, 0.1], [0.6, 0.0]]) accents.push(oklchToHex({ L, C, H: h }))
accents.push('#ffffff', '#000000', '#ffff00', '#00ff00', '#0000ff')

test('every accent × theme × tint passes WCAG AA on all checked pairs', () => {
  const failures = []
  for (const accent of accents) {
    for (const theme of concreteThemes) {
      for (const [tintEnabled, tint] of [[false, 0], [true, 0], [true, 50], [true, 100]]) {
        const r = buildTokens({ ...DEFAULT_APPEARANCE, accent, theme, tintEnabled, tint }, theme)
        for (const c of r.checks) {
          if (c.ratio < c.min - 0.01) failures.push(`${accent} ${theme} tint=${tintEnabled ? tint : 'off'}: ${c.label} ${c.ratio.toFixed(2)}`)
        }
      }
    }
  }
  assert.deepEqual(failures.slice(0, 10), [], `${failures.length} failing pairs`)
})

test('the default (Warm Brown, accent light, 50%) keeps today\'s colours', () => {
  const t = buildTokens(DEFAULT_APPEARANCE, 'accent-light').tokens
  assert.equal(t.page, '#f0e8d0')
  assert.equal(t.surface, '#fefcf5')
  assert.equal(t.accent, '#622b14')
  assert.equal(t['accent-text'], '#622b14')
  assert.equal(t.text, '#2c1a0e')
  assert.equal(t['on-accent'], '#e4d6a9')
  assert.ok(contrast(t['text-muted'], t.surface) >= 4.5, 'muted text is darkened just enough for AA')
})

test('a pale accent keeps its colour on buttons but gets a readable text shade', () => {
  const r = buildTokens({ ...DEFAULT_APPEARANCE, accent: '#fdba74', theme: 'light' }, 'light')
  assert.equal(r.tokens.accent, '#fdba74')
  assert.equal(r.tokens['on-accent'], '#111111')
  assert.ok(r.notes.accentText.adjusted)
  assert.ok(r.notes.accentText.ratio >= 4.5)
})

test('dark themes: warning / error / success colours stay readable', () => {
  const s = statusTokens(true)
  const surfaces = concreteThemes.filter((th) => th.includes('dark')).map((th) => buildTokens({ ...DEFAULT_APPEARANCE, theme: th }, th).tokens.surface)
  for (const hue of STATUS_HUES) {
    for (const textShade of [600, 700, 800, 900]) {
      for (const bgShade of [50, 100]) {
        const ratio = contrast(s[`st-${hue}-${textShade}`], s[`s-${hue}-${bgShade}`])
        assert.ok(ratio >= 4.5, `${hue}-${textShade} on ${hue}-${bgShade}: ${ratio.toFixed(2)}`)
      }
      for (const bg of surfaces) assert.ok(contrast(s[`st-${hue}-${textShade}`], bg) >= 4.5, `${hue}-${textShade} on ${bg}`)
    }
  }
})

test('stored settings are cleaned up', () => {
  assert.deepEqual(normalizeAppearance(null), { ...DEFAULT_APPEARANCE })
  const n = normalizeAppearance({ accent: '#ABCDEF', theme: 'neon', tint: 250, fontSize: 'huge' })
  assert.equal(n.accent, '#abcdef')
  assert.equal(n.theme, DEFAULT_APPEARANCE.theme)
  assert.equal(n.tint, 100)
  assert.equal(n.fontSize, 'normal')
})
