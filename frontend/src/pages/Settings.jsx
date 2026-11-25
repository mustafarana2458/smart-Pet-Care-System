/**
 * Settings > Appearance: accent colour, theme, accent-tinted backgrounds, font size,
 * reduce animations. Every change applies instantly (CSS variables) and is saved to the
 * account and to this device (see src/theme).
 */
import { useEffect, useState } from 'react'
import { Check, Palette, RotateCcw, Sun, Moon, Monitor, Type, Sparkles, AlertTriangle, CheckCircle2, Cloud, CloudOff } from 'lucide-react'
import { useTheme } from '../theme/ThemeContext'
import { ACCENTS, THEMES, DEFAULT_APPEARANCE } from '../theme/palette'
import { hexToOklch, isHex } from '../theme/color'
import usePageTitle from '../hooks/usePageTitle'

const colourName = (hex) => (hex === '#ffffff' ? 'white' : hex === '#111111' || hex === '#0b0b0b' ? 'black' : hex)

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="card">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-cream-light flex items-center justify-center text-dark shrink-0"><Icon size={17} /></div>
        <div>
          <h2 className="font-display text-base font-bold text-text-main">{title}</h2>
          {description && <p className="text-xs text-text-muted mt-0.5">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

function Switch({ checked, onChange, label, id }) {
  return (
    <label htmlFor={id} className="flex items-center justify-between gap-4 cursor-pointer select-none">
      <span className="text-sm font-medium text-text-main">{label}</span>
      <span className="relative inline-flex">
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="w-11 h-6 rounded-full bg-cream-dark peer-checked:bg-dark transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-mid" />
        <span className="absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-parchment shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

/** Small picture of a theme: page, sidebar strip, a card with text lines and an accent button. */
function ThemePreview({ tokens: t }) {
  return (
    <div className="h-20 rounded-lg overflow-hidden flex border" style={{ background: t.page, borderColor: t.border }} aria-hidden="true">
      <div className="w-5 shrink-0 flex flex-col items-center gap-1 pt-2" style={{ background: t.chrome, borderRight: `1px solid ${t.border}` }}>
        <span className="w-2.5 h-2.5 rounded" style={{ background: t.accent }} />
        <span className="w-2.5 h-1 rounded-full" style={{ background: t['text-muted'] }} />
        <span className="w-2.5 h-1 rounded-full" style={{ background: t['text-muted'] }} />
      </div>
      <div className="flex-1 p-2">
        <div className="rounded-md p-1.5 h-full flex flex-col justify-between" style={{ background: t.surface, border: `1px solid ${t.border}` }}>
          <div>
            <span className="block h-1.5 w-3/4 rounded-full" style={{ background: t.text }} />
            <span className="block h-1 w-1/2 rounded-full mt-1" style={{ background: t['text-muted'] }} />
          </div>
          <span className="self-start h-3 w-8 rounded" style={{ background: t.accent }} />
        </div>
      </div>
    </div>
  )
}

export default function Settings() {
  usePageTitle('Settings')
  const { appearance: a, update, reset, result, preview, saveState, signedIn } = useTheme()
  const [hexDraft, setHexDraft] = useState(a.accent)
  useEffect(() => { setHexDraft(a.accent) }, [a.accent])

  const hexValid = isHex(hexDraft.startsWith('#') ? hexDraft : `#${hexDraft}`)
  const commitHex = (value) => {
    const v = value.trim().startsWith('#') ? value.trim() : `#${value.trim()}`
    if (isHex(v)) update({ accent: v.toLowerCase() })
  }

  const { onAccent, accentText } = result.notes
  const nearlyGrey = hexToOklch(a.accent).C < 0.03
  const isPreset = ACCENTS.some((p) => p.hex === a.accent)
  const shownChecks = result.checks.filter((c) => ['Text on page', 'Text on cards', 'Text on sidebar / top bar', 'Secondary text on cards', 'Accent text on cards', 'Button text on accent'].includes(c.label))
  const isDefault = Object.keys(DEFAULT_APPEARANCE).every((k) => DEFAULT_APPEARANCE[k] === a[k])

  return (
    <div className="p-4 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-main">Settings</h1>
          <p className="text-sm text-text-muted mt-0.5">Appearance: colours, theme and text size. Changes apply straight away.</p>
        </div>
        <SaveStatus state={saveState} signedIn={signedIn} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          {/* ── Accent colour ── */}
          <Section icon={Palette} title="Accent colour" description="Used for buttons, the active menu item, links and highlights.">
            <div className="flex flex-wrap items-center gap-3">
              {ACCENTS.map((p) => {
                const active = a.accent === p.hex
                return (
                  <button key={p.id} type="button" onClick={() => update({ accent: p.hex })} title={p.name} aria-label={p.name} aria-pressed={active}
                    className={`relative w-10 h-10 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-mid
                                ${active ? 'border-text-main scale-110' : 'border-border'}`}
                    style={{ background: p.hex }}>
                    {active && <Check size={16} className="absolute inset-0 m-auto" style={{ color: hexToOklch(p.hex).L > 0.65 ? '#111' : '#fff' }} />}
                  </button>
                )
              })}
              {/* Colour wheel = native colour picker */}
              <label title="Pick any colour" className={`relative w-10 h-10 rounded-full border-2 cursor-pointer transition-transform hover:scale-110
                                 ${!isPreset ? 'border-text-main scale-110' : 'border-border'}`}
                style={{ background: 'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)' }}>
                <input type="color" value={a.accent} onChange={(e) => update({ accent: e.target.value })} aria-label="Custom accent colour"
                  className="absolute inset-0 opacity-0 cursor-pointer" />
                {!isPreset && <span className="absolute inset-2 rounded-full border-2 border-white" style={{ background: a.accent }} />}
              </label>
              <div className="flex items-center gap-2">
                <label htmlFor="accent-hex" className="text-xs font-semibold text-text-soft">Hex</label>
                <input id="accent-hex" value={hexDraft} maxLength={7} spellCheck={false}
                  onChange={(e) => { setHexDraft(e.target.value); commitHex(e.target.value) }}
                  onBlur={() => setHexDraft(a.accent)}
                  aria-invalid={!hexValid}
                  className={`w-28 font-mono text-sm px-3 py-2 rounded-lg border bg-cream-light text-text-main outline-none focus:ring-2 focus:ring-mid/30
                              ${hexValid ? 'border-border' : 'border-red-400'}`} />
              </div>
            </div>
            {!hexValid && <p className="text-xs text-red-600 mt-2">Enter a colour like #14B8A6.</p>}

            <div className="mt-4 space-y-1.5 text-xs text-text-soft">
              <p className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-green-700 shrink-0" />
                Text on this accent is <strong className="text-text-main">{colourName(onAccent.color)}</strong> (contrast {onAccent.ratio.toFixed(1)}:1).
              </p>
              {accentText.adjusted && (
                <p className="flex items-start gap-1.5">
                  <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-px" />
                  <span>
                    This colour is hard to read as text on your backgrounds, so text uses a deeper shade{' '}
                    <span className="inline-block w-3 h-3 rounded-sm align-middle mx-1 border border-border" style={{ background: accentText.color }} />
                    <code>{accentText.color}</code> ({accentText.ratio.toFixed(1)}:1). Buttons keep your exact colour.
                  </span>
                </p>
              )}
              {nearlyGrey && (
                <p className="flex items-start gap-1.5"><AlertTriangle size={14} className="text-amber-700 shrink-0 mt-px" />This colour is almost grey, so the accent-tinted themes will look neutral.</p>
              )}
            </div>
          </Section>

          {/* ── Theme ── */}
          <Section icon={Sun} title="Theme" description="The accent themes are built from your accent colour.">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {THEMES.map((th) => {
                const active = a.theme === th.id
                const Icon = th.id === 'system' ? Monitor : th.dark ? Moon : Sun
                return (
                  <button key={th.id} type="button" onClick={() => update({ theme: th.id })} aria-pressed={active}
                    className={`text-left rounded-xl border-2 p-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-mid
                                ${active ? 'border-dark bg-cream-light' : 'border-border hover:border-sage'}`}>
                    {th.id === 'system' ? (
                      <div className="relative h-20 rounded-lg overflow-hidden" aria-hidden="true">
                        <div className="absolute inset-0"><ThemePreview tokens={preview('light').tokens} /></div>
                        <div className="absolute inset-0" style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}><ThemePreview tokens={buildDark(preview)} /></div>
                      </div>
                    ) : (
                      <ThemePreview tokens={preview(th.id).tokens} />
                    )}
                    <div className="flex items-center gap-1.5 mt-2 px-0.5">
                      <Icon size={13} className="text-text-muted" />
                      <span className="text-xs font-semibold text-text-main">{th.name}</span>
                      {active && <Check size={13} className="ml-auto text-dark" />}
                    </div>
                    {th.note && <p className="text-[11px] text-text-muted px-0.5">{th.note}</p>}
                  </button>
                )
              })}
            </div>
          </Section>

          {/* ── Accent backgrounds ── */}
          <Section icon={Sparkles} title="Accent backgrounds" description="Mix your accent into the page, sidebar, top bar and card backgrounds.">
            <Switch id="tint-enabled" label="Tint backgrounds with accent" checked={a.tintEnabled} onChange={(v) => update({ tintEnabled: v })} />
            <div className={`mt-4 ${a.tintEnabled ? '' : 'opacity-50'}`}>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <label htmlFor="tint" className="font-medium text-text-main">Background tint</label>
                <span className="font-mono text-xs text-text-soft">{a.tint}%</span>
              </div>
              <input id="tint" type="range" min="0" max="100" step="5" value={a.tint} disabled={!a.tintEnabled}
                onChange={(e) => update({ tint: Number(e.target.value) })}
                className="w-full" style={{ accentColor: 'rgb(var(--c-accent))' }} />
            </div>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
              {shownChecks.map((c) => (
                <li key={c.label} className="flex items-center justify-between gap-2">
                  <span className="text-text-soft">{c.label}</span>
                  <span className={`font-mono font-semibold ${c.ratio >= c.min ? 'text-green-700' : 'text-red-700'}`}>
                    {c.ratio.toFixed(1)}:1 {c.ratio >= c.min ? '✓ AA' : '✗'}
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          {/* ── Text & motion ── */}
          <Section icon={Type} title="Text and motion">
            <p className="text-sm font-medium text-text-main mb-2">Font size</p>
            <div role="radiogroup" aria-label="Font size" className="inline-flex rounded-xl border border-border p-1 bg-cream-light mb-5">
              {[['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']].map(([id, label]) => (
                <button key={id} type="button" role="radio" aria-checked={a.fontSize === id} onClick={() => update({ fontSize: id })}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${a.fontSize === id ? 'bg-dark text-cream' : 'text-text-soft hover:text-text-main'}`}>
                  {label}
                </button>
              ))}
            </div>
            <Switch id="reduce-motion" label="Reduce animations" checked={a.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
            <p className="text-xs text-text-muted mt-1">Also on automatically when your device asks for less motion.</p>
          </Section>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={reset} disabled={isDefault}
              className="btn-outline inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <RotateCcw size={14} /> Reset to default
            </button>
            <span className="text-xs text-text-muted">Warm Brown, accent light theme, 50% tint, normal text.</span>
          </div>
        </div>

        {/* ── Live preview ── */}
        <aside className="xl:sticky xl:top-20">
          <section className="card" aria-label="Live preview">
            <h2 className="font-display text-base font-bold text-text-main mb-4">Live preview</h2>
            <div className="flex flex-wrap gap-2 mb-4">
              <button type="button" className="px-4 py-2 rounded-xl bg-dark text-cream text-sm font-semibold hover:bg-mid transition-colors">Primary button</button>
              <button type="button" className="btn-outline">Secondary</button>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="filter-btn active">Active chip</span>
              <span className="filter-btn">Inactive chip</span>
            </div>
            <input type="range" defaultValue="60" aria-label="Sample slider" className="w-full mb-4" style={{ accentColor: 'rgb(var(--c-accent))' }} />
            <div className="rounded-xl bg-cream-light border border-border p-3 space-y-1 mb-4">
              <p className="text-sm font-semibold text-text-main">Primary text</p>
              <p className="text-sm text-text-soft">Secondary text for descriptions.</p>
              <p className="text-xs text-text-muted">Muted text for small details.</p>
              <p className="text-sm font-semibold text-dark">Accent text and links</p>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle size={14} className="shrink-0 mt-px" />
              Warnings and disclaimers keep their colours in every theme.
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}

/** The dark half of the "System" card always shows the plain Dark theme. */
const buildDark = (preview) => preview('dark').tokens

function SaveStatus({ state, signedIn }) {
  if (!signedIn) return null
  const map = {
    saving: [Cloud, 'Saving…', 'text-text-muted'],
    saved: [Check, 'Saved to your account', 'text-green-700'],
    error: [CloudOff, "Couldn't save to your account; kept on this device", 'text-red-700'],
  }
  if (!map[state]) return null
  const [Icon, text, cls] = map[state]
  return <p role="status" className={`flex items-center gap-1.5 text-xs font-semibold ${cls}`}><Icon size={14} /> {text}</p>
}
