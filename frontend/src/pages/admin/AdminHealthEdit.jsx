/**
 * Admin → Health Guide → Edit (report FR-14): "Admin updates guidance → System saves data".
 * Vaccination schedules are shown on the public page but not edited here.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { adminApi } from '../../api/admin'
import { LoadingState, ErrorState } from '../../components/ui/States'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import {
  TextInput, TextArea, LinesField, SelectInput, Checkbox, FormSection, SourcesEditor,
  FormActions, Notice, EditedLine, FieldError,
} from '../../components/admin/AdminForm'
import { CATEGORIES, SEVERITY } from '../../utils/health'
import usePageTitle from '../../hooks/usePageTitle'

const LISTS = [
  ['symptoms', 'Symptoms'], ['causes', 'Causes'], ['prevention', 'Prevention'], ['vetCare', 'What a vet does'],
  ['firstAid', 'First aid (safe first steps)'], ['tips', 'Care tips'], ['urgentSigns', 'See a vet immediately if…'],
]

function toForm(g) {
  const f = {
    title: g.title, summary: g.summary, species: g.species, category: g.category, severity: g.severity,
    pakistanNote: g.pakistanNote || '', zoonotic: !!g.zoonotic, zoonoticNote: g.zoonoticNote || '',
    tags: g.tags || [], sources: (g.sources || []).map((s) => ({ title: s.title, url: s.url || '' })), reviewedBy: g.reviewedBy || '',
  }
  for (const [key] of LISTS) f[key] = g[key] || []
  return f
}

function toBody(f) {
  const lines = (list) => list.map((s) => s.trim()).filter(Boolean)
  const body = { ...f, tags: lines(f.tags) }
  for (const [key] of LISTS) body[key] = lines(f[key])
  return body
}

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c.id, label: c.label }))
const SEVERITY_OPTIONS = ['info', 'moderate', 'serious', 'emergency'].map((value) => ({ value, label: SEVERITY[value].label }))

export default function AdminHealthEdit() {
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
  usePageTitle(form ? `${form.title} · Admin` : 'Edit topic · Admin')

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const data = await adminApi.healthGuide(slug)
      const f = toForm(data.guide)
      setForm(f); setOriginal(JSON.stringify(f))
      setState({ status: 'ready', guide: data.guide, linkedBreeds: data.linkedBreeds })
    } catch (err) {
      setState({ status: 'error', message: err.message })
    }
  }, [slug])
  useEffect(() => { load() }, [load])

  const dirty = useMemo(() => form && JSON.stringify(form) !== original, [form, original])
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const toggleSpecies = (sp, on) => set('species', on ? [...new Set([...form.species, sp])] : form.species.filter((s) => s !== sp))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true); setErrors({}); setNotice(null)
    try {
      const r = await adminApi.saveHealthGuide(slug, toBody(form))
      const f = toForm(r.guide)
      setForm(f); setOriginal(JSON.stringify(f))
      setState((s) => ({ ...s, guide: r.guide }))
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
      await adminApi.deleteHealthGuide(slug)
      navigate('/admin/health', { replace: true })
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
      setDeleting(false); setConfirmDelete(false)
    }
  }

  if (state.status === 'loading') return <LoadingState label="Loading health topic…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={load} />
  const { guide, linkedBreeds } = state

  return (
    <form onSubmit={submit} noValidate className="space-y-4 max-w-4xl">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/admin/health" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mid hover:text-dark"><ArrowLeft size={15} /> All topics</Link>
        <Link to={`/health/${guide.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-mid">View public page <ExternalLink size={11} /></Link>
      </div>
      <div>
        <h2 className="font-display text-xl font-bold text-text-main">{guide.title}</h2>
        <p className="text-xs text-text-muted">Linked from {linkedBreeds} breed profile{linkedBreeds === 1 ? '' : 's'}.{guide.schedule?.length ? ' The vaccination schedule is not edited here.' : ''}</p>
        <EditedLine item={guide} />
      </div>

      <Notice notice={notice} onDone={() => setNotice(null)} />

      <FormSection title="Basics">
        <TextInput id="g-title" label="Title" value={form.title} onChange={(v) => set('title', v)} error={errors.title} maxLength={150} />
        <TextArea id="g-summary" label="Summary" rows={3} value={form.summary} onChange={(v) => set('summary', v)} error={errors.summary} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SelectInput id="g-category" label="Category" value={form.category} options={CATEGORY_OPTIONS} onChange={(v) => set('category', v)} error={errors.category} />
          <SelectInput id="g-severity" label="Severity" value={form.severity} options={SEVERITY_OPTIONS} onChange={(v) => set('severity', v)} error={errors.severity} />
          <fieldset>
            <legend className="block text-xs font-semibold text-text-main mb-1.5">For</legend>
            <div className="flex gap-4 pt-2.5">
              <Checkbox id="g-dog" label="Dogs" checked={form.species.includes('dog')} onChange={(on) => toggleSpecies('dog', on)} />
              <Checkbox id="g-cat" label="Cats" checked={form.species.includes('cat')} onChange={(on) => toggleSpecies('cat', on)} />
            </div>
            <FieldError msg={errors.species} />
          </fieldset>
        </div>
      </FormSection>

      <FormSection title="Guidance" description="One item per line. Empty lists are not shown on the page.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {LISTS.map(([key, label]) => (
            <LinesField key={key} id={`g-${key}`} label={label} rows={4} value={form[key]} onChange={(v) => set(key, v)} error={errors[key]} />
          ))}
        </div>
      </FormSection>

      <FormSection title="Pakistan note and people's health">
        <TextArea id="g-pk" label="Pakistan note" rows={2} value={form.pakistanNote} onChange={(v) => set('pakistanNote', v)} error={errors.pakistanNote} />
        <Checkbox id="g-zoo" label="Can spread to people (zoonotic)" checked={form.zoonotic} onChange={(v) => set('zoonotic', v)} />
        {form.zoonotic && <TextArea id="g-zoonote" label="Zoonotic note" rows={2} value={form.zoonoticNote} onChange={(v) => set('zoonoticNote', v)} error={errors.zoonoticNote} />}
        <LinesField id="g-tags" label="Search words" rows={2} value={form.tags} onChange={(v) => set('tags', v)} error={errors.tags}
          hint="Extra words people may search for, including local names. One per line." />
      </FormSection>

      <FormSection title="Sources and review">
        <SourcesEditor value={form.sources} onChange={(v) => set('sources', v)} errors={errors} linkRequired />
        <TextInput id="g-reviewed" label="Reviewed by (vet name)" value={form.reviewedBy} onChange={(v) => set('reviewedBy', v)} error={errors.reviewedBy}
          hint="e.g. Dr. A. Khan, DVM. Changing it sets today as the review date." maxLength={120} />
      </FormSection>

      <FormActions saving={saving} dirty={dirty} onCancel={() => navigate('/admin/health')}
        extra={<button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-red-600 px-3 py-2 rounded-lg hover:bg-red-50">Remove</button>} />

      <ConfirmDialog open={confirmDelete} danger loading={deleting} confirmLabel="Remove topic" title={`Remove "${guide.title}"?`}
        message="The topic disappears from the Health Guide, and breed pages stop linking to it." onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
    </form>
  )
}
