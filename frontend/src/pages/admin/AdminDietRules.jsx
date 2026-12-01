/**
 * Admin → Diet Rules (report FR-15 "Manage Diet Rules").
 *   Edit rules → Save: stored as a new version; new diet plans use it, saved plans keep theirs.
 *   Restore previous rules (the use case's alternative flow): any earlier version, or the
 *   original values (version 0), becomes the newest version again.
 * Energy factor = how many times the resting energy requirement (RER = 70 × kg^0.75) a pet needs.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import { adminApi } from '../../api/admin'
import { LoadingState, ErrorState } from '../../components/ui/States'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { NumberInput, TextInput, FormSection, FormActions, Notice } from '../../components/admin/AdminForm'
import usePageTitle from '../../hooks/usePageTitle'

/** [path in rules, label] for every editable number. */
const DOG_FACTORS = [
  ['factors.dog.puppyUnder4Months', 'Puppy under 4 months'],
  ['factors.dog.puppy4MonthsToAdult', 'Puppy, 4 months to adult'],
  ['factors.dog.adult.low', 'Adult, low activity'],
  ['factors.dog.adult.normalNeutered', 'Adult, neutered'],
  ['factors.dog.adult.normalIntact', 'Adult, not neutered'],
  ['factors.dog.adult.active', 'Adult, active'],
  ['factors.dog.adult.working', 'Adult, working'],
  ['factors.dog.senior.low', 'Senior, low activity'],
  ['factors.dog.senior.normal', 'Senior, normal'],
  ['factors.dog.senior.active', 'Senior, active'],
  ['factors.dog.senior.working', 'Senior, working'],
]
const CAT_FACTORS = [
  ['factors.cat.kitten', 'Kitten'],
  ['factors.cat.adult.low', 'Adult, inactive / indoor'],
  ['factors.cat.adult.normalNeutered', 'Adult, neutered'],
  ['factors.cat.adult.normalIntact', 'Adult, not neutered'],
  ['factors.cat.adult.activeNeutered', 'Adult, active, neutered'],
  ['factors.cat.adult.activeIntact', 'Adult, active, not neutered'],
  ['factors.cat.senior.low', 'Senior, low activity'],
  ['factors.cat.senior.normal', 'Senior, normal'],
  ['factors.cat.senior.active', 'Senior, active'],
]
const OTHER = [
  ['treatPercent', 'Treats: at most', '% of daily calories'],
  ['waterMlPerKcal', 'Water per kcal', 'ml'],
  ['weightFlagPercent', 'Weight warning beyond the breed range by', '%'],
]
const ALL_PATHS = [...DOG_FACTORS, ...CAT_FACTORS, ...OTHER].map(([p]) => p)

const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj)
function setIn(obj, path, value) {
  const keys = path.split('.')
  let o = obj
  for (const k of keys.slice(0, -1)) o = o[k] ??= {}
  o[keys.at(-1)] = value
}

/** Rules → { path: "text" } for the inputs. */
const toForm = (rules) => Object.fromEntries(ALL_PATHS.map((p) => [p, String(get(rules, p) ?? '')]))
/** { path: "text" } → rules object (empty box = null, which the server reports as a field error). */
function toRules(values) {
  const rules = {}
  for (const p of ALL_PATHS) setIn(rules, p, values[p] === '' ? null : Number(values[p]))
  return rules
}

const fmtWhen = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '')

export default function AdminDietRules() {
  usePageTitle('Diet Rules · Admin')
  const [state, setState] = useState({ status: 'loading' })
  const [values, setValues] = useState({})
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const [restoreTarget, setRestoreTarget] = useState(null)
  const [restoring, setRestoring] = useState(false)

  const apply = useCallback((data) => {
    setState({ status: 'ready', current: data.current, versions: data.versions })
    setValues(toForm(data.current.rules))
    setNote('')
  }, [])

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try { apply(await adminApi.dietRules()) } catch (err) { setState({ status: 'error', message: err.message }) }
  }, [apply])
  useEffect(() => { load() }, [load])

  const dirty = useMemo(() => state.status === 'ready' && (JSON.stringify(values) !== JSON.stringify(toForm(state.current.rules)) || note !== ''),
    [values, note, state])

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true); setErrors({}); setNotice(null)
    try {
      const r = await adminApi.saveDietRules(toRules(values), note)
      apply(r)
      setNotice({ type: 'ok', text: r.message })
    } catch (err) {
      // Server paths look like "rules.factors.dog.adult.low"; inputs use the part after "rules."
      setErrors(Object.fromEntries(Object.entries(err.fieldErrors || {}).map(([k, v]) => [k.replace(/^rules\./, ''), v])))
      setNotice({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const doRestore = async () => {
    setRestoring(true)
    try {
      const r = await adminApi.restoreDietRules(restoreTarget.version)
      apply(r)
      setErrors({})
      setNotice({ type: 'ok', text: r.message })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    } finally {
      setRestoring(false); setRestoreTarget(null)
    }
  }

  if (state.status === 'loading') return <LoadingState label="Loading diet rules…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={load} />
  const { current, versions } = state
  const input = ([path, label, suffix]) => (
    <NumberInput key={path} id={`r-${path}`} label={label} suffix={suffix ?? '× RER'} step="0.05"
      value={values[path]} onChange={(v) => setValues((s) => ({ ...s, [path]: v }))} error={errors[path]} />
  )

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
      <form onSubmit={submit} noValidate className="space-y-4 min-w-0">
        <div className="card !py-3 text-sm text-text-soft">
          New diet plans use <strong className="text-text-main">version {current.version}</strong>
          {current.version === 0 ? ' (the original WSAVA / AAHA values).' : `, saved ${fmtWhen(current.createdAt)}${current.createdBy ? ` by ${current.createdBy.name}` : ''}.`}
          {' '}Saved plans keep the numbers they were made with.
        </div>
        <Notice notice={notice} onDone={() => setNotice(null)} />

        <FormSection title="Dogs: energy factors" description="Daily energy = resting energy (RER) × factor. Factors are between 0.5 and 6.">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{DOG_FACTORS.map(input)}</div>
        </FormSection>
        <FormSection title="Cats: energy factors">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{CAT_FACTORS.map(input)}</div>
        </FormSection>
        <FormSection title="Treats, water and weight check">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{OTHER.map(input)}</div>
        </FormSection>
        <FormSection title="What changed?">
          <TextInput id="r-note" label="Note for the history (optional)" value={note} onChange={setNote} error={errors.note} maxLength={200}
            placeholder="e.g. Lower factors for indoor cats, as advised by Dr. Khan" />
        </FormSection>

        <FormActions saving={saving} dirty={dirty} saveLabel="Save as new version"
          onCancel={() => { setValues(toForm(current.rules)); setNote(''); setErrors({}) }} />
      </form>

      <aside className="card space-y-3" aria-labelledby="rules-history">
        <h2 id="rules-history" className="font-display text-base font-bold text-text-main flex items-center gap-2"><History size={16} /> Versions</h2>
        <p className="text-xs text-text-muted">Restoring copies an earlier version into a new one; nothing is lost.</p>
        <ul className="space-y-2">
          {versions.map((v) => (
            <li key={v.version} className={`rounded-xl border px-3 py-2.5 text-xs ${v.version === current.version ? 'border-dark bg-cream-light' : 'border-border'}`}>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-text-main text-sm flex-1">Version {v.version}{v.version === current.version && <span className="text-mid"> · in use</span>}</p>
                {v.version !== current.version && (
                  <button type="button" onClick={() => setRestoreTarget(v)} className="inline-flex items-center gap-1 font-semibold text-mid hover:text-dark">
                    <RotateCcw size={12} /> Restore
                  </button>
                )}
              </div>
              <p className="text-text-muted mt-0.5">{v.note || 'No note'}</p>
              {v.createdAt && <p className="text-text-muted">{fmtWhen(v.createdAt)}{v.createdBy ? ` · ${v.createdBy.name}` : ''}</p>}
            </li>
          ))}
        </ul>
      </aside>

      <ConfirmDialog open={!!restoreTarget} loading={restoring} confirmLabel="Restore"
        title={restoreTarget?.version === 0 ? 'Restore the original values?' : `Restore version ${restoreTarget?.version}?`}
        message="These rules become the newest version and are used for new diet plans. Your current rules stay in the history."
        onConfirm={doRestore} onCancel={() => setRestoreTarget(null)} />
    </div>
  )
}
