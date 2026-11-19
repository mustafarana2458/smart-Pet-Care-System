/**
 * Add / edit pet modal with photo upload.
 * Validates on the client for instant feedback; the server validates again and its
 * per-field errors are shown under the matching inputs.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Save, ImagePlus, Trash2 } from 'lucide-react'
import { petsApi } from '../../api/pets'
import { breedsApi } from '../../api/breeds'
import { assetUrl } from '../../api/http'
import { FormAlert } from '../auth/AuthLayout'
import { Spinner } from '../ui/States'
import { PET_TYPE_EMOJI, NEUTER_LABEL, ACTIVITY_LABEL } from '../../utils/pets'

const MAX_PHOTO_MB = 5
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const BLANK = {
  name: '', type: 'dog', breed: '', gender: 'unknown', neutered: 'unknown', activityLevel: 'normal',
  ageYears: '', ageMonths: '', weightKg: '', notes: '',
}

/** Convert an API pet into form values. */
function toFormValues(pet) {
  if (!pet) return BLANK
  return {
    name: pet.name,
    type: pet.type,
    breed: pet.breed || '',
    gender: pet.gender || 'unknown',
    neutered: pet.neutered || 'unknown',
    activityLevel: pet.activityLevel || 'normal',
    ageYears: pet.age ? String(pet.age.years) : '',
    ageMonths: pet.age ? String(pet.age.months) : '',
    weightKg: pet.weightKg ?? '',
    notes: pet.notes || '',
  }
}

function isWholeInRange(value, min, max) {
  if (value === '') return true
  const n = Number(value)
  return Number.isInteger(n) && n >= min && n <= max
}

function validate(v) {
  const e = {}
  if (!v.name.trim()) e.name = 'Pet name is required.'
  else if (v.name.trim().length > 40) e.name = 'Pet name must be at most 40 characters.'
  if (!['dog', 'cat'].includes(v.type)) e.type = 'Please choose Dog or Cat.'
  if (v.breed.trim().length > 60) e.breed = 'Breed must be at most 60 characters.'
  if (!isWholeInRange(v.ageYears, 0, 30)) e.ageYears = 'Years must be a whole number from 0 to 30.'
  if (!isWholeInRange(v.ageMonths, 0, 11)) e.ageMonths = 'Months must be a whole number from 0 to 11.'
  if (v.weightKg !== '') {
    const w = Number(v.weightKg)
    if (Number.isNaN(w) || w < 0.1 || w > 150) e.weightKg = 'Weight must be between 0.1 and 150 kg.'
  }
  if (v.notes.length > 1000) e.notes = 'Notes must be at most 1000 characters.'
  return e
}

const labelCls = 'block text-xs font-semibold text-text-main mb-1.5'
// Same look as the auth inputs, without the space reserved for a leading icon
const inputCls = 'auth-input !pl-4'
const errCls = (err) => (err ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : '')

function FieldError({ msg }) {
  return msg ? <p className="text-xs text-red-600 mt-1">{msg}</p> : null
}

/**
 * Props:
 *  - pet: existing pet to edit, or null to create a new one
 *  - defaults: initial values for a new pet (e.g. { type, breed } from a detection result)
 *  - defaultPhotoUrl: photo used for a new pet unless the user changes/removes it
 *  - title: optional heading override
 *  - onSubmit(payload, { photo, removePhoto }): optional custom save (must resolve to { pet })
 */
export default function PetFormModal({ open, pet, defaults, defaultPhotoUrl, title, onSubmit, onClose, onSaved }) {
  const editing = !!pet
  // The photo shown before the user picks a new one: the pet's own, or the provided default
  const existingPhotoUrl = editing ? pet.photoUrl : defaultPhotoUrl
  const fileRef = useRef(null)
  const [values, setValues] = useState(BLANK)
  const [photo, setPhoto] = useState(null) // newly chosen File
  const [removePhoto, setRemovePhoto] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Reset the form whenever the modal opens (for a new pet or a different pet)
  useEffect(() => {
    if (!open) return
    setValues(pet ? toFormValues(pet) : { ...BLANK, ...defaults })
    setPhoto(null)
    setRemovePhoto(false)
    setErrors({})
    setFormError('')
  }, [open, pet, defaults])

  // Breed suggestions for the selected pet type (choosing one links the breed profile)
  const [breedNames, setBreedNames] = useState([])
  useEffect(() => {
    if (!open) return undefined
    let cancelled = false
    breedsApi.list({ species: values.type })
      .then(({ breeds }) => { if (!cancelled) setBreedNames(breeds.map((b) => b.name)) })
      .catch(() => { if (!cancelled) setBreedNames([]) })
    return () => { cancelled = true }
  }, [open, values.type])

  // Local preview URL for a newly selected file (revoked when it changes)
  const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo])
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  // Close on Escape (unless saving)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, saving, onClose])

  if (!open) return null

  const currentPhoto = previewUrl || (!removePhoto && existingPhotoUrl ? assetUrl(existingPhotoUrl) : null)

  const set = (name) => (e) => {
    setValues((p) => ({ ...p, [name]: e.target.value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }))
  }

  const choosePhoto = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same file again later
    if (!file) return
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((p) => ({ ...p, photo: 'Please choose a JPG, PNG or WebP image.' }))
      return
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setErrors((p) => ({ ...p, photo: `Image is too large. Maximum size is ${MAX_PHOTO_MB} MB.` }))
      return
    }
    setErrors((p) => ({ ...p, photo: undefined }))
    setPhoto(file)
    setRemovePhoto(false)
  }

  const clearPhoto = () => {
    setPhoto(null)
    if (existingPhotoUrl) setRemovePhoto(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    const v = validate(values)
    setErrors(v)
    if (Object.keys(v).length) return

    const payload = { ...values, name: values.name.trim(), breed: values.breed.trim(), notes: values.notes.trim() }
    setSaving(true)
    try {
      const { pet: saved } = onSubmit
        ? await onSubmit(payload, { photo, removePhoto })
        : editing
          ? await petsApi.update(pet.id, payload, { photo, removePhoto })
          : await petsApi.create(payload, { photo })
      onSaved(saved)
    } catch (err) {
      setErrors(err.fieldErrors || {})
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="pet-form-title"
        className="bg-parchment sm:rounded-2xl rounded-t-2xl border border-border shadow-lg w-full max-w-lg
                   max-h-[95vh] overflow-y-auto p-5 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <h2 id="pet-form-title" className="font-display text-xl font-bold text-text-main">
            {title || (editing ? `Edit ${pet.name}` : 'Add New Pet')}
          </h2>
          <button onClick={onClose} disabled={saving} aria-label="Close"
            className="text-text-muted hover:text-text-main"><X size={18} /></button>
        </div>

        <FormAlert message={formError} />

        <form onSubmit={submit} noValidate className="space-y-4">
          {/* Photo */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-cream-light border-2 border-border overflow-hidden
                            flex items-center justify-center text-4xl shrink-0">
              {currentPhoto
                ? <img src={currentPhoto} alt="Pet preview" className="w-full h-full object-cover" />
                : <span aria-hidden="true">{PET_TYPE_EMOJI[values.type]}</span>}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="btn-outline flex items-center gap-1.5 !py-1.5">
                  <ImagePlus size={14} /> {currentPhoto ? 'Change photo' : 'Add photo'}
                </button>
                {currentPhoto && (
                  <button type="button" onClick={clearPhoto}
                    className="btn-outline flex items-center gap-1.5 !py-1.5 !text-red-700 hover:!border-red-300">
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-text-muted">JPG, PNG or WebP · max {MAX_PHOTO_MB} MB · optional</p>
              <FieldError msg={errors.photo} />
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp"
              className="hidden" onChange={choosePhoto} />
          </div>

          {/* Name */}
          <div>
            <label htmlFor="pet-name" className={labelCls}>Pet Name</label>
            <input id="pet-name" value={values.name} onChange={set('name')} placeholder="e.g. Max"
              className={`${inputCls} ${errCls(errors.name)}`} maxLength={40} />
            <FieldError msg={errors.name} />
          </div>

          {/* Type + Gender */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pet-type" className={labelCls}>Type</label>
              <select id="pet-type" value={values.type} onChange={set('type')}
                className={`${inputCls} ${errCls(errors.type)}`}>
                <option value="dog">Dog</option>
                <option value="cat">Cat</option>
              </select>
              <FieldError msg={errors.type} />
            </div>
            <div>
              <label htmlFor="pet-gender" className={labelCls}>Gender</label>
              <select id="pet-gender" value={values.gender} onChange={set('gender')} className={inputCls}>
                <option value="unknown">Unknown</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          {/* Breed */}
          <div>
            <label htmlFor="pet-breed" className={labelCls}>
              Breed <span className="font-normal text-text-muted">(optional)</span>
            </label>
            <input id="pet-breed" value={values.breed} onChange={set('breed')} list="pet-breed-options"
              placeholder="Start typing, e.g. German Shepherd, or Mixed / local"
              className={`${inputCls} ${errCls(errors.breed)}`} maxLength={60} autoComplete="off" />
            <datalist id="pet-breed-options">
              {breedNames.map((n) => <option key={n} value={n} />)}
            </datalist>
            <p className="text-[11px] text-text-muted mt-1">Pick a breed from the list to see its breed health and use it in diet plans.</p>
            <FieldError msg={errors.breed} />
          </div>

          {/* Age */}
          <div>
            <span className={labelCls}>Age <span className="font-normal text-text-muted">(optional)</span></span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input aria-label="Age in years" type="number" inputMode="numeric" min="0" max="30"
                  value={values.ageYears} onChange={set('ageYears')} placeholder="Years"
                  className={`${inputCls} ${errCls(errors.ageYears)}`} />
                <FieldError msg={errors.ageYears} />
              </div>
              <div>
                <input aria-label="Additional months" type="number" inputMode="numeric" min="0" max="11"
                  value={values.ageMonths} onChange={set('ageMonths')} placeholder="Months (0–11)"
                  className={`${inputCls} ${errCls(errors.ageMonths)}`} />
                <FieldError msg={errors.ageMonths} />
              </div>
            </div>
          </div>

          {/* Weight */}
          <div>
            <label htmlFor="pet-weight" className={labelCls}>
              Weight (kg) <span className="font-normal text-text-muted">(optional)</span>
            </label>
            <input id="pet-weight" type="number" inputMode="decimal" step="0.1" min="0.1" max="150"
              value={values.weightKg} onChange={set('weightKg')} placeholder="e.g. 28.5"
              className={`${inputCls} ${errCls(errors.weightKg)}`} />
            <FieldError msg={errors.weightKg} />
          </div>

          {/* Neutered + activity (used by the diet planner) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pet-neutered" className={labelCls}>Neutered / spayed</label>
              <select id="pet-neutered" value={values.neutered} onChange={set('neutered')} className={inputCls}>
                {Object.entries(NEUTER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pet-activity" className={labelCls}>Activity level</label>
              <select id="pet-activity" value={values.activityLevel} onChange={set('activityLevel')} className={inputCls}>
                {Object.entries(ACTIVITY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="pet-notes" className={labelCls}>
              Notes <span className="font-normal text-text-muted">(optional)</span>
            </label>
            <textarea id="pet-notes" rows={3} value={values.notes} onChange={set('notes')} maxLength={1000}
              placeholder="Allergies, medication, temperament…"
              className={`${inputCls} resize-y ${errCls(errors.notes)}`} />
            <div className="flex justify-between">
              <FieldError msg={errors.notes} />
              <span className="text-[11px] text-text-muted ml-auto">{values.notes.length}/1000</span>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} disabled={saving} className="flex-1 btn-outline">Cancel</button>
            <button type="submit" disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 bg-dark text-cream text-sm
                         font-semibold py-2.5 rounded-xl hover:bg-mid transition-colors disabled:opacity-70">
              {saving ? <Spinner size="sm" className="border-cream border-t-transparent" /> : <Save size={14} />}
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Pet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
