/**
 * Diet plan inputs for one pet. Pre-filled from the pet profile; asks for anything missing
 * (weight, age, expected adult size of mixed-breed dogs).
 */
import { useEffect, useState } from 'react'
import { Calculator } from 'lucide-react'
import { FormAlert } from '../auth/AuthLayout'
import { Spinner } from '../ui/States'
import useBreedMatch from '../breeds/useBreedMatch'
import { ACTIVITY_LABEL, NEUTER_LABEL } from '../../utils/pets'
import { SIZE_LABEL } from '../../utils/breeds'

const labelCls = 'block text-xs font-semibold text-text-main mb-1.5'
const inputCls = 'auth-input !pl-4'
const errCls = (e) => (e ? 'border-red-400' : '')
const FieldError = ({ msg }) => (msg ? <p className="text-xs text-red-600 mt-1">{msg}</p> : null)

const FOOD_TYPES = {
  dog: [
    { id: 'dry', label: 'Dry food (kibble)', hint: 'Default 3,500 kcal/kg if not entered' },
    { id: 'wet', label: 'Wet / canned food', hint: 'Default 1,000 kcal/kg if not entered' },
    { id: 'home', label: 'Home-cooked', hint: 'Example meals with local foods' },
  ],
  cat: [
    { id: 'dry', label: 'Dry food (kibble)', hint: 'Default 3,800 kcal/kg if not entered' },
    { id: 'wet', label: 'Wet food (pouches / cans)', hint: 'Default 900 kcal/kg if not entered' },
    { id: 'home', label: 'Home-cooked', hint: 'Not recommended as a main diet for cats' },
  ],
}

export default function DietPlanForm({ pet, onSubmit, submitting, serverError, serverFieldErrors }) {
  const needsAge = !pet.age
  const { status: breedStatus, profile } = useBreedMatch({ slug: pet.breedSlug, name: pet.breed, species: pet.type })
  const needsSize = pet.type === 'dog' && breedStatus === 'ready' && !profile?.sizeGroup

  const [v, setV] = useState({})
  const [errors, setErrors] = useState({})

  // Reset to the pet's values whenever another pet is selected
  useEffect(() => {
    setV({
      weightKg: pet.weightKg ?? '',
      ageYears: '', ageMonths: '',
      neutered: pet.neutered || 'unknown',
      activityLevel: pet.activityLevel || 'normal',
      foodType: 'dry',
      foodKcalPerKg: '',
      medicalCondition: false,
      expectedSize: '',
      updatePet: true,
    })
    setErrors({})
  }, [pet.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setErrors(serverFieldErrors || {}) }, [serverFieldErrors])

  const set = (name) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setV((p) => ({ ...p, [name]: value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }))
  }

  const validate = () => {
    const e = {}
    const w = Number(v.weightKg)
    if (v.weightKg === '' || Number.isNaN(w) || w < 0.1 || w > 150) e.weightKg = 'Please enter the current weight (0.1–150 kg).'
    if (needsAge) {
      const y = v.ageYears === '' ? 0 : Number(v.ageYears)
      const m = v.ageMonths === '' ? 0 : Number(v.ageMonths)
      if (v.ageYears === '' && v.ageMonths === '') e.ageYears = 'Please enter your pet’s age.'
      else if (!Number.isInteger(y) || y < 0 || y > 30) e.ageYears = 'Years must be 0–30.'
      else if (!Number.isInteger(m) || m < 0 || m > 11) e.ageMonths = 'Months must be 0–11.'
    }
    if (v.foodKcalPerKg !== '' && v.foodType !== 'home') {
      const k = Number(v.foodKcalPerKg)
      if (Number.isNaN(k) || k < 500 || k > 6000) e.foodKcalPerKg = 'Enter 500–6000 kcal/kg (from the bag label), or leave empty.'
    }
    if (needsSize && !v.expectedSize) e.expectedSize = 'Please choose the expected adult size.'
    return e
  }

  const submit = (e) => {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) return
    onSubmit({
      petId: pet.id,
      weightKg: Number(v.weightKg),
      ...(needsAge ? { ageYears: v.ageYears === '' ? 0 : Number(v.ageYears), ageMonths: v.ageMonths === '' ? 0 : Number(v.ageMonths) } : {}),
      neutered: v.neutered,
      activityLevel: v.activityLevel,
      foodType: v.foodType,
      ...(v.foodType !== 'home' && v.foodKcalPerKg !== '' ? { foodKcalPerKg: Number(v.foodKcalPerKg) } : {}),
      medicalCondition: !!v.medicalCondition,
      ...(needsSize ? { expectedSize: v.expectedSize } : {}),
      updatePet: !!v.updatePet,
    })
  }

  if (!v.foodType) return null

  return (
    <form onSubmit={submit} noValidate className="card space-y-4">
      <h2 className="font-display text-base font-bold text-text-main">Plan details for {pet.name}</h2>
      <FormAlert message={serverError} />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="diet-weight" className={labelCls}>Current weight (kg)</label>
          <input id="diet-weight" type="number" inputMode="decimal" step="0.1" min="0.1" max="150"
            value={v.weightKg} onChange={set('weightKg')} className={`${inputCls} ${errCls(errors.weightKg)}`} placeholder="e.g. 28.5" />
          <FieldError msg={errors.weightKg} />
        </div>
        <div>
          <label htmlFor="diet-neutered" className={labelCls}>Neutered / spayed</label>
          <select id="diet-neutered" value={v.neutered} onChange={set('neutered')} className={inputCls}>
            {Object.entries(NEUTER_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </div>

      {needsAge && (
        <div>
          <span className={labelCls}>Age (not in the pet profile yet)</span>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <input aria-label="Age in years" type="number" min="0" max="30" value={v.ageYears} onChange={set('ageYears')}
                placeholder="Years" className={`${inputCls} ${errCls(errors.ageYears)}`} />
              <FieldError msg={errors.ageYears} />
            </div>
            <div>
              <input aria-label="Additional months" type="number" min="0" max="11" value={v.ageMonths} onChange={set('ageMonths')}
                placeholder="Months (0–11)" className={`${inputCls} ${errCls(errors.ageMonths)}`} />
              <FieldError msg={errors.ageMonths} />
            </div>
          </div>
        </div>
      )}

      <div>
        <label htmlFor="diet-activity" className={labelCls}>Activity level</label>
        <select id="diet-activity" value={v.activityLevel} onChange={set('activityLevel')} className={inputCls}>
          {Object.entries(ACTIVITY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      {needsSize && (
        <div>
          <label htmlFor="diet-size" className={labelCls}>Expected adult size</label>
          <select id="diet-size" value={v.expectedSize} onChange={set('expectedSize')} className={`${inputCls} ${errCls(errors.expectedSize)}`}>
            <option value="">Choose…</option>
            {Object.entries(SIZE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <p className="text-[11px] text-text-muted mt-1">Needed because the breed’s size is unknown (e.g. mixed breed): large dogs grow for longer.</p>
          <FieldError msg={errors.expectedSize} />
        </div>
      )}

      <fieldset>
        <legend className={labelCls}>Main food</legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FOOD_TYPES[pet.type].map((f) => (
            <label key={f.id} className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm transition-colors
                     ${v.foodType === f.id ? 'border-dark bg-cream-light' : 'border-border hover:bg-cream-light'}`}>
              <input type="radio" name="foodType" value={f.id} checked={v.foodType === f.id} onChange={set('foodType')} className="accent-dark mr-2" />
              <span className="font-semibold text-text-main">{f.label}</span>
              <span className="block text-[11px] text-text-muted mt-0.5 ml-5">{f.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {v.foodType !== 'home' && (
        <div>
          <label htmlFor="diet-kcal" className={labelCls}>
            Food energy from the bag label (kcal/kg) <span className="font-normal text-text-muted">(optional)</span>
          </label>
          <input id="diet-kcal" type="number" inputMode="numeric" min="500" max="6000" value={v.foodKcalPerKg} onChange={set('foodKcalPerKg')}
            placeholder="e.g. 3650 (look for “Metabolisable energy” or “kcal/kg”)" className={`${inputCls} ${errCls(errors.foodKcalPerKg)}`} />
          <FieldError msg={errors.foodKcalPerKg} />
        </div>
      )}

      <label className="flex items-start gap-2 cursor-pointer text-sm text-text-soft">
        <input type="checkbox" checked={v.medicalCondition} onChange={set('medicalCondition')} className="accent-dark mt-1" />
        <span>My pet has a diagnosed medical condition (e.g. kidney disease, diabetes, food allergy)</span>
      </label>
      <label className="flex items-start gap-2 cursor-pointer text-sm text-text-soft">
        <input type="checkbox" checked={v.updatePet} onChange={set('updatePet')} className="accent-dark mt-1" />
        <span>Also save weight, neuter status and activity to {pet.name}’s profile</span>
      </label>

      <button type="submit" disabled={submitting || breedStatus === 'loading'}
        className="w-full flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold py-3 rounded-xl hover:bg-mid transition-colors disabled:opacity-70">
        {submitting ? <Spinner size="sm" className="border-cream border-t-transparent" /> : <Calculator size={15} />}
        {submitting ? 'Calculating…' : 'Generate diet plan'}
      </button>
    </form>
  )
}
