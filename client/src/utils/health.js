/** Labels, styles and small rules for the Health Guide. */

export const CATEGORIES = [
  { id: 'infectious',  label: 'Infectious diseases', emoji: '🦠', bg: 'bg-tint-red' },
  { id: 'parasites',   label: 'Parasites',           emoji: '🪲', bg: 'bg-tint-orange' },
  { id: 'skin',        label: 'Skin & allergies',    emoji: '🩹', bg: 'bg-tint-purple' },
  { id: 'emergency',   label: 'Emergencies',         emoji: '🚨', bg: 'bg-tint-red' },
  { id: 'conditions',  label: 'Long-term conditions', emoji: '🫀', bg: 'bg-tint-pink' },
  { id: 'vaccination', label: 'Vaccination',         emoji: '💉', bg: 'bg-tint-blue' },
  { id: 'care',        label: 'General care',        emoji: '💚', bg: 'bg-tint-green' },
]
export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

export const SEVERITY = {
  emergency: { label: 'Emergency', cls: 'bg-red-100 text-red-700' },
  serious:   { label: 'Serious',   cls: 'bg-orange-100 text-orange-700' },
  moderate:  { label: 'Moderate',  cls: 'bg-yellow-100 text-yellow-800' },
  info:      { label: 'Guide',     cls: 'bg-blue-100 text-blue-700' },
}

/**
 * Seasonal alerts for Pakistan, based on the current month.
 * May–Aug: heat; Jul–Sep: monsoon (ticks, leptospirosis). Months are 1-12.
 */
const SEASONAL_ALERTS = [
  {
    id: 'heat',
    months: [5, 6, 7, 8],
    title: 'Hot season: watch out for heat stroke',
    text: 'Walk pets early morning or after sunset, give shade and fresh water, and never leave them in a car.',
    slugs: ['heat-stroke', 'summer-and-travel-care'],
  },
  {
    id: 'monsoon',
    months: [7, 8, 9],
    title: 'Monsoon season: ticks and leptospirosis risk',
    text: 'Check your pet for ticks daily and keep dogs away from flood water and puddles.',
    slugs: ['tick-fever', 'leptospirosis', 'fleas-and-ticks'],
  },
]

export function currentSeasonalAlerts(date = new Date()) {
  const month = date.getMonth() + 1
  return SEASONAL_ALERTS.filter((a) => a.months.includes(month))
}

/**
 * Key health topics for one pet, based on its type, age and gender.
 * Young = under 12 months (or unknown age is treated as adult).
 */
export function recommendedTopicsForPet(pet) {
  const young = pet.age ? pet.age.totalMonths < 12 : false
  if (pet.type === 'dog') {
    return young
      ? ['vaccination-schedule-dogs', 'canine-parvovirus', 'intestinal-worms']
      : ['vaccination-schedule-dogs', 'tick-fever', 'heat-stroke']
  }
  return young
    ? ['vaccination-schedule-cats', 'feline-panleukopenia', 'intestinal-worms']
    : ['vaccination-schedule-cats', pet.gender === 'male' ? 'urinary-blockage-cats' : 'cat-flu', 'fleas-and-ticks']
}
