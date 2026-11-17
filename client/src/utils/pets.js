/** Display helpers for pet data coming from the API. */

export const PET_TYPE_LABEL = { dog: 'Dog', cat: 'Cat' }
export const PET_TYPE_EMOJI = { dog: '🐕', cat: '🐈' }
export const GENDER_LABEL = { male: 'Male', female: 'Female', unknown: 'Unknown' }

/** "3 yrs 2 mos", "5 mos", "1 yr", or "Unknown" */
export function formatAge(age) {
  if (!age) return 'Unknown'
  const { years, months } = age
  const parts = []
  if (years) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`)
  if (months || !years) parts.push(`${months} ${months === 1 ? 'mo' : 'mos'}`)
  return parts.join(' ')
}

export function formatWeight(kg) {
  return kg === null || kg === undefined ? 'Unknown' : `${kg} kg`
}
