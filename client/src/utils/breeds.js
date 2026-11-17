/** Display helpers for breed profiles. */

export const SIZE_LABEL = { toy: 'Toy', small: 'Small', medium: 'Medium', large: 'Large', giant: 'Giant' }

export const HEAT_LABEL = {
  low: { text: 'Low heat tolerance', cls: 'bg-red-100 text-red-700' },
  moderate: { text: 'Moderate heat tolerance', cls: 'bg-amber-100 text-amber-800' },
  good: { text: 'Good heat tolerance', cls: 'bg-green-100 text-green-700' },
}

export const TIER_LABEL = { full: 'Detailed profile', short: 'Short profile', basic: 'Basic profile' }

/** "29–36 kg" or "29–36 kg (male), 25–32 kg (female)" */
export function formatWeightRange(weightKg) {
  if (!weightKg) return null
  const { male, female } = weightKg
  const r = (x) => `${x.min}–${x.max} kg`
  return male.min === female.min && male.max === female.max ? r(male) : `${r(male)} (male), ${r(female)} (female)`
}

export const formatLife = (life) => (life ? `${life.min}–${life.max} years` : null)
