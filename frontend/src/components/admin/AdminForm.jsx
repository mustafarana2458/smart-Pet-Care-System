/**
 * Building blocks for the Admin Panel forms (same look as the rest of the app).
 * Field errors from the server use dotted paths (e.g. "healthIssues.2.name"); every input
 * takes the error for its own path, so problems show next to the right box.
 */
import { useEffect, useState } from 'react'
import { Plus, Trash2, Save } from 'lucide-react'
import { Spinner } from '../ui/States'
import ConfirmDialog from '../ui/ConfirmDialog'

export const labelCls = 'block text-xs font-semibold text-text-main mb-1.5'
export const inputCls = 'auth-input !pl-4'
const errCls = (err) => (err ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : '')

export function FieldError({ msg }) {
  return msg ? <p className="text-xs text-red-600 mt-1">{msg}</p> : null
}

/** Label + control + hint + error. */
export function Field({ label, id, hint, error, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label htmlFor={id} className={labelCls}>{label}</label>}
      {children}
      {hint && !error && <p className="text-[11px] text-text-muted mt-1">{hint}</p>}
      <FieldError msg={error} />
    </div>
  )
}

export function TextInput({ id, label, value, onChange, error, hint, className, ...rest }) {
  return (
    <Field label={label} id={id} hint={hint} error={error} className={className}>
      <input id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} ${errCls(error)}`} aria-invalid={!!error} {...rest} />
    </Field>
  )
}

export function TextArea({ id, label, value, onChange, error, hint, rows = 3, className }) {
  return (
    <Field label={label} id={id} hint={hint} error={error} className={className}>
      <textarea id={id} rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} resize-y min-h-[2.75rem] leading-relaxed ${errCls(error)}`} aria-invalid={!!error} />
    </Field>
  )
}

/** A list of short texts edited as one line per item. */
export function LinesField({ id, label, value, onChange, error, rows = 3, hint = 'One item per line.' }) {
  return (
    <TextArea id={id} label={label} rows={rows} hint={hint} error={error}
      value={(value || []).join('\n')}
      onChange={(text) => onChange(text.split('\n'))} />
  )
}

export function SelectInput({ id, label, value, onChange, options, error, className }) {
  return (
    <Field label={label} id={id} error={error} className={className}>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} ${errCls(error)}`} aria-invalid={!!error}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  )
}

export function NumberInput({ id, label, value, onChange, error, step = 'any', min, max, suffix, className }) {
  return (
    <Field label={label} id={id} error={error} className={className}>
      <div className="relative">
        <input id={id} type="number" inputMode="decimal" step={step} min={min} max={max}
          value={value ?? ''} onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} ${suffix ? '!pr-12' : ''} ${errCls(error)}`} aria-invalid={!!error} />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-muted pointer-events-none">{suffix}</span>}
      </div>
    </Field>
  )
}

export function Checkbox({ id, label, checked, onChange }) {
  return (
    <label htmlFor={id} className="flex items-start gap-2 text-sm text-text-soft cursor-pointer">
      <input id={id} type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 accent-dark" />
      <span>{label}</span>
    </label>
  )
}

/** Card section with a heading. */
export function FormSection({ title, description, children }) {
  return (
    <section className="card space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-text-main">{title}</h2>
        {description && <p className="text-xs text-text-muted mt-0.5">{description}</p>}
      </div>
      {children}
    </section>
  )
}

/** Editable list of sources (title + link). `prefix` is the error path, e.g. "sources". */
export function SourcesEditor({ value, onChange, errors, prefix = 'sources', linkRequired = false }) {
  const list = value || []
  const set = (i, key, v) => onChange(list.map((s, j) => (j === i ? { ...s, [key]: v } : s)))
  return (
    <div className="space-y-3">
      {list.map((s, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-start">
          <TextInput id={`${prefix}-${i}-title`} label={i === 0 ? 'Source title' : undefined} value={s.title}
            onChange={(v) => set(i, 'title', v)} error={errors[`${prefix}.${i}.title`]} placeholder="e.g. Merck Veterinary Manual" />
          <TextInput id={`${prefix}-${i}-url`} label={i === 0 ? `Link${linkRequired ? '' : ' (optional)'}` : undefined} value={s.url}
            onChange={(v) => set(i, 'url', v)} error={errors[`${prefix}.${i}.url`]} placeholder="https://…" inputMode="url" />
          <button type="button" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label={`Remove source ${i + 1}`}
            className={`p-2.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 justify-self-end ${i === 0 ? 'sm:mt-6' : ''}`}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <FieldError msg={errors[prefix]} />
      <button type="button" onClick={() => onChange([...list, { title: '', url: '' }])}
        className="btn-outline inline-flex items-center gap-1.5"><Plus size={14} /> Add source</button>
    </div>
  )
}

/**
 * Save / Cancel bar, kept at the bottom of the screen while editing.
 * Cancel asks before throwing away unsaved changes (use case alternative flow "Admin cancels").
 */
export function FormActions({ saving, dirty, onCancel, saveLabel = 'Save changes', extra }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <div className="sticky bottom-0 z-10 -mx-4 sm:mx-0 px-4 sm:px-5 py-3 bg-parchment/95 backdrop-blur border-t sm:border border-border sm:rounded-xl shadow-card
                      flex flex-wrap items-center gap-2 no-print">
        {/* Status text on wider screens; on phones the disabled/enabled Save button says enough */}
        <span className="hidden sm:block text-xs text-text-muted flex-1">{dirty ? 'You have unsaved changes.' : 'No unsaved changes.'}</span>
        <span className="flex-1 sm:hidden" />
        {extra}
        <button type="button" onClick={() => (dirty ? setConfirm(true) : onCancel())} disabled={saving} className="btn-outline">Cancel</button>
        <button type="submit" disabled={saving || !dirty}
          className="inline-flex items-center gap-2 bg-dark text-cream text-sm font-semibold px-4 py-2 rounded-lg hover:bg-mid disabled:opacity-60 disabled:cursor-not-allowed">
          {saving ? <Spinner size="sm" className="!border-cream !border-t-transparent" /> : <Save size={15} />} {saveLabel}
        </button>
      </div>
      <ConfirmDialog open={confirm} title="Discard changes?" message="Your changes on this page have not been saved."
        confirmLabel="Discard" danger onConfirm={() => { setConfirm(false); onCancel() }} onCancel={() => setConfirm(false)} />
    </>
  )
}

/** Small green / red message after saving; disappears after a few seconds. */
export function Notice({ notice, onDone }) {
  useEffect(() => {
    if (!notice || notice.type === 'error') return undefined
    const t = setTimeout(onDone, 4000)
    return () => clearTimeout(t)
  }, [notice, onDone])
  if (!notice) return null
  const cls = notice.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-green-200 bg-green-50 text-green-800'
  return <div role={notice.type === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-2.5 text-sm ${cls}`}>{notice.text}</div>
}

/** "Edited by Ayesha on 2 Dec 2026" line for content changed in the Admin Panel. */
export function EditedLine({ item }) {
  if (!item?.adminEditedAt) return <p className="text-xs text-text-muted">Original content (not changed in the Admin Panel).</p>
  return (
    <p className="text-xs text-text-muted">
      Last changed in the Admin Panel{item.editedBy ? ` by ${item.editedBy.name}` : ''} on {new Date(item.adminEditedAt).toLocaleString()}.
    </p>
  )
}
