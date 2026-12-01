/**
 * Admin → Breeds → Edit (report FR-13): "Admin edits breed data → System saves changes".
 * Every text and number people read on the breed page can be edited; health issues can be
 * added, removed and linked to a Health Guide topic. Cancel discards the changes.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, ExternalLink } from 'lucide-react'
import { adminApi } from '../../api/admin'
import { LoadingState, ErrorState } from '../../components/ui/States'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import {
  TextInput, TextArea, LinesField, SelectInput, NumberInput, Checkbox, FormSection, SourcesEditor,
  FormActions, Notice, EditedLine, FieldError,
} from '../../components/admin/AdminForm'
import { SIZE_LABEL, TIER_LABEL } from '../../utils/breeds'
import usePageTitle from '../../hooks/usePageTitle'

const numText = (v) => (v == null ? '' : String(v))
const toNum = (v) => (v === '' || v == null ? null : Number(v))

/** Server data → form state (numbers as text so the boxes can be empty while typing). */
function toForm(b) {
  const range = (r) => ({ min: numText(r?.min), max: numText(r?.max) })
  return {
    name: b.name,
    overview: b.overview || '',
    sizeGroup: b.sizeGroup || '',
    weightKg: { male: range(b.weightKg?.male), female: range(b.weightKg?.female) },
    lifeExpectancyYears: range(b.lifeExpectancyYears),
    weightNote: b.weightNote || '',
    healthIssues: (b.healthIssues || []).map((i) => ({ ...i, healthGuideSlug: i.healthGuideSlug || '' })),
    care: { coat: b.care?.coat || '', exercise: b.care?.exercise || '', heatTolerance: b.care?.heatTolerance || '', heatNote: b.care?.heatNote || '' },
    dietNotes: b.dietNotes || [],
    generalGuidanceOnly: !!b.generalGuidanceOnly,
    note: b.note || '',
    sources: (b.sources || []).map((s) => ({ title: s.title, url: s.url || '' })),
    reviewedBy: b.reviewedBy || '',
  }
}

/** Form state → request body. */
function toBody(f) {
  const range = (r) => ({ min: toNum(r.min), max: toNum(r.max) })
  const lines = (list) => list.map((s) => s.trim()).filter(Boolean)
  return {
    ...f,
    sizeGroup: f.sizeGroup || null,
    weightKg: { male: range(f.weightKg.male), female: range(f.weightKg.female) },
    lifeExpectancyYears: range(f.lifeExpectancyYears),
    healthIssues: f.healthIssues.map((i) => ({
      name: i.name, explanation: i.explanation, earlySigns: lines(i.earlySigns || []), prevention: lines(i.prevention || []),
      healthGuideSlug: i.healthGuideSlug || null,
    })),
    care: { ...f.care, heatTolerance: f.care.heatTolerance || null },
    dietNotes: lines(f.dietNotes),
  }
}

const SIZE_OPTIONS = [{ value: '', label: 'Not set' }, ...Object.entries(SIZE_LABEL).map(([value, label]) => ({ value, label }))]
const HEAT_OPTIONS = [{ value: '', label: 'Not set' }, { value: 'low', label: 'Low' }, { value: 'moderate', label: 'Moderate' }, { value: 'good', label: 'Good' }]

export default function AdminBreedEdit() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState({ status: 'loading' })
  const [form, setForm] = useState(null)
  const [original, setOriginal] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  usePageTitle(form ? `${form.name} · Admin` : 'Edit breed · Admin')

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const data = await adminApi.breed(slug)
      const f = toForm(data.breed)
      setForm(f); setOriginal(JSON.stringify(f))
      setState({ status: 'ready', breed: data.breed, topics: data.topics })
    } catch (err) {
      setState({ status: 'error', message: err.message })
    }
  }, [slug])
  useEffect(() => { load() }, [load])

  const dirty = useMemo(() => form && JSON.stringify(form) !== original, [form, original])
  const set = (path, value) => setForm((f) => {
    const next = structuredClone(f)
    const keys = path.split('.')
    let o = next
    for (const k of keys.slice(0, -1)) o = o[k]
    o[keys.at(-1)] = value
    return next
  })
  const setIssue = (i, key, value) => set(`healthIssues.${i}.${key}`, value)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true); setErrors({}); setNotice(null)
    try {
      const r = await adminApi.saveBreed(slug, toBody(form))
      const f = toForm(r.breed)
      setForm(f); setOriginal(JSON.stringify(f))
      setState((s) => ({ ...s, breed: r.breed }))
      setNotice({ type: 'ok', text: r.message })
    } catch (err) {
      setErrors(err.fieldErrors || {})
      setNotice({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const doDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.deleteBreed(slug)
      navigate('/admin/breeds', { replace: true })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
      setDeleting(false); setConfirmDelete(false)
    }
  }

  if (state.status === 'loading') return <LoadingState label="Loading breed profile…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={load} />
  const { breed, topics } = state
  const topicOptions = [{ value: '', label: 'No linked topic' }, ...topics.map((t) => ({ value: t.slug, label: t.title }))]

  return (
    <form onSubmit={submit} noValidate className="space-y-4 max-w-4xl">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/admin/breeds" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mid hover:text-dark"><ArrowLeft size={15} /> All breeds</Link>
        <Link to={`/breeds/${breed.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-mid">View public page <ExternalLink size={11} /></Link>
      </div>
      <div>
        <h2 className="font-display text-xl font-bold text-text-main">{breed.name}</h2>
        <p className="text-xs text-text-muted">{breed.species === 'cat' ? 'Cat' : 'Dog'} · {TIER_LABEL[breed.tier]} · AI labels and technical fields are not edited here.</p>
        <EditedLine item={breed} />
      </div>

      <Notice notice={notice} onDone={() => setNotice(null)} />

      <FormSection title="Basics">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_12rem] gap-4">
          <TextInput id="b-name" label="Breed name" value={form.name} onChange={(v) => set('name', v)} error={errors.name} maxLength={80} />
          <SelectInput id="b-size" label="Size group" value={form.sizeGroup} onChange={(v) => set('sizeGroup', v)} options={SIZE_OPTIONS} error={errors.sizeGroup} />
        </div>
        <TextArea id="b-overview" label="Overview" rows={4} value={form.overview} onChange={(v) => set('overview', v)} error={errors.overview} />
      </FormSection>

      <FormSection title="Weight and life span" description="Typical adult values. Leave a box empty when there is no value (e.g. AKC “up to” ranges).">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <NumberInput id="b-mmin" label="Male min" suffix="kg" value={form.weightKg.male.min} onChange={(v) => set('weightKg.male.min', v)} error={errors['weightKg.male.min']} />
          <NumberInput id="b-mmax" label="Male max" suffix="kg" value={form.weightKg.male.max} onChange={(v) => set('weightKg.male.max', v)} error={errors['weightKg.male.max']} />
          <NumberInput id="b-fmin" label="Female min" suffix="kg" value={form.weightKg.female.min} onChange={(v) => set('weightKg.female.min', v)} error={errors['weightKg.female.min']} />
          <NumberInput id="b-fmax" label="Female max" suffix="kg" value={form.weightKg.female.max} onChange={(v) => set('weightKg.female.max', v)} error={errors['weightKg.female.max']} />
          <NumberInput id="b-lmin" label="Life min" suffix="yrs" value={form.lifeExpectancyYears.min} onChange={(v) => set('lifeExpectancyYears.min', v)} error={errors['lifeExpectancyYears.min']} />
          <NumberInput id="b-lmax" label="Life max" suffix="yrs" value={form.lifeExpectancyYears.max} onChange={(v) => set('lifeExpectancyYears.max', v)} error={errors['lifeExpectancyYears.max']} />
        </div>
        <TextArea id="b-wnote" label="Weight note" rows={2} value={form.weightNote} onChange={(v) => set('weightNote', v)} error={errors.weightNote} />
      </FormSection>

      <FormSection title={`Health issues (${form.healthIssues.length})`} description="Shown on the breed page, pet profiles and AI results.">
        {form.healthIssues.map((issue, i) => (
          <div key={i} className="rounded-xl border border-border bg-cream-light/50 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <TextInput id={`hi-${i}-name`} label={`Issue ${i + 1}`} className="flex-1" value={issue.name}
                onChange={(v) => setIssue(i, 'name', v)} error={errors[`healthIssues.${i}.name`]} />
              <button type="button" onClick={() => set('healthIssues', form.healthIssues.filter((_, j) => j !== i))}
                aria-label={`Remove issue ${i + 1}`} className="mt-6 p-2.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
            </div>
            <TextArea id={`hi-${i}-exp`} label="Explanation" rows={3} value={issue.explanation} onChange={(v) => setIssue(i, 'explanation', v)} error={errors[`healthIssues.${i}.explanation`]} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <LinesField id={`hi-${i}-signs`} label="Early signs" value={issue.earlySigns} onChange={(v) => setIssue(i, 'earlySigns', v)} error={errors[`healthIssues.${i}.earlySigns`]} />
              <LinesField id={`hi-${i}-prev`} label="Prevention and screening" value={issue.prevention} onChange={(v) => setIssue(i, 'prevention', v)} error={errors[`healthIssues.${i}.prevention`]} />
            </div>
            <SelectInput id={`hi-${i}-topic`} label="Linked Health Guide topic" value={issue.healthGuideSlug} options={topicOptions}
              onChange={(v) => setIssue(i, 'healthGuideSlug', v)} error={errors[`healthIssues.${i}.healthGuideSlug`]} />
          </div>
        ))}
        <FieldError msg={errors.healthIssues} />
        <button type="button" onClick={() => set('healthIssues', [...form.healthIssues, { name: '', explanation: '', earlySigns: [], prevention: [], healthGuideSlug: '' }])}
          className="btn-outline inline-flex items-center gap-1.5"><Plus size={14} /> Add health issue</button>
      </FormSection>

      <FormSection title="Care">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextArea id="b-coat" label="Coat care" value={form.care.coat} onChange={(v) => set('care.coat', v)} error={errors['care.coat']} />
          <TextArea id="b-exercise" label="Exercise" value={form.care.exercise} onChange={(v) => set('care.exercise', v)} error={errors['care.exercise']} />
          <SelectInput id="b-heat" label="Heat tolerance" value={form.care.heatTolerance} options={HEAT_OPTIONS} onChange={(v) => set('care.heatTolerance', v)} error={errors['care.heatTolerance']} />
          <TextArea id="b-heatnote" label="Heat note" rows={2} value={form.care.heatNote} onChange={(v) => set('care.heatNote', v)} error={errors['care.heatNote']} />
        </div>
      </FormSection>

      <FormSection title="Diet notes" description="Breed-specific notes added to diet plans for this breed.">
        <LinesField id="b-diet" label="Diet notes" rows={4} value={form.dietNotes} onChange={(v) => set('dietNotes', v)} error={errors.dietNotes} />
      </FormSection>

      <FormSection title="Notes, sources and review">
        <Checkbox id="b-general" label="General guidance only (no reliable breed-specific data exists)" checked={form.generalGuidanceOnly} onChange={(v) => set('generalGuidanceOnly', v)} />
        <TextArea id="b-note" label="Note" rows={2} value={form.note} onChange={(v) => set('note', v)} error={errors.note} />
        <SourcesEditor value={form.sources} onChange={(v) => set('sources', v)} errors={errors} />
        <TextInput id="b-reviewed" label="Reviewed by (vet name)" value={form.reviewedBy} onChange={(v) => set('reviewedBy', v)} error={errors.reviewedBy}
          hint="e.g. Dr. A. Khan, DVM. Changing it sets today as the review date." maxLength={120} />
      </FormSection>

      <FormActions saving={saving} dirty={dirty} onCancel={() => navigate('/admin/breeds')}
        extra={!breed.required && (
          <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-red-600 px-3 py-2 rounded-lg hover:bg-red-50">Delete</button>
        )} />

      <ConfirmDialog open={confirmDelete} danger loading={deleting} confirmLabel="Delete profile" title={`Delete ${breed.name}?`}
        message="The profile disappears from Breed Health, pet profiles and AI results." onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
    </form>
  )
}
