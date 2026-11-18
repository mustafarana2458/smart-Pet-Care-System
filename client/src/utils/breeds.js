/** Display helpers for breed profiles. */

export const SIZE_LABEL = { toy: 'Toy', small: 'Small', medium: 'Medium', large: 'Large', giant: 'Giant' }

export const HEAT_LABEL = {
  low: { text: 'Low heat tolerance', cls: 'bg-red-100 text-red-700' },
  moderate: { text: 'Moderate heat tolerance', cls: 'bg-amber-100 text-amber-800' },
  good: { text: 'Good heat tolerance', cls: 'bg-green-100 text-green-700' },
}

export const TIER_LABEL = { full: 'Detailed profile', short: 'Short profile', basic: 'Basic profile' }

/** One range: "29–36 kg", "about 39 kg", "up to 14 kg", "45 kg and up" (either end may be null). */
function formatOne(r) {
  if (!r) return null
  if (r.min != null && r.max != null) return r.min === r.max ? `about ${r.min} kg` : `${r.min}–${r.max} kg`
  if (r.max != null) return `up to ${r.max} kg`
  return `${r.min} kg and up`
}

/** "29–36 kg" or "29–41 kg (male), 23–32 kg (female)" */
export function formatWeightRange(weightKg) {
  if (!weightKg) return null
  const m = formatOne(weightKg.male)
  const f = formatOne(weightKg.female)
  if (!m && !f) return null
  return m === f ? m : [m && `${m} (male)`, f && `${f} (female)`].filter(Boolean).join(', ')
}

export const formatLife = (life) => (life ? `${life.min}–${life.max} years` : null)
