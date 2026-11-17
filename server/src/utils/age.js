/**
 * Age helpers. Users enter an age (years + months); we store an estimated birth date so
 * the age stays correct over time, and convert back to years + months when reading.
 */

/** Birth date that is `years` years and `months` months before `now`. */
export function birthDateFromAge(years, months, now = new Date()) {
  const totalMonths = (years || 0) * 12 + (months || 0);
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCMonth(d.getUTCMonth() - totalMonths);
  return d;
}

/** { years, months, totalMonths } elapsed since `birthDate`, or null if unknown. */
export function ageFromBirthDate(birthDate, now = new Date()) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  let totalMonths = (now.getUTCFullYear() - b.getUTCFullYear()) * 12 + (now.getUTCMonth() - b.getUTCMonth());
  if (now.getUTCDate() < b.getUTCDate()) totalMonths -= 1; // the current month isn't complete yet
  totalMonths = Math.max(0, totalMonths);
  return { years: Math.floor(totalMonths / 12), months: totalMonths % 12, totalMonths };
}
