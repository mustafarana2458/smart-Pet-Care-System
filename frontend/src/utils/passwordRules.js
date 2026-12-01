/**
 * Password policy (supervisor SRS FR-1.6), the same rules the server checks in
 * backend/src/validators/auth.schemas.js (passwordProblems). Used by the sign-up page for
 * the live checklist and for the field error. Sign-in does not apply these rules, so accounts
 * created before the policy still work.
 */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 && p.length <= 72, message: (p) => (p.length > 72 ? 'Password must be at most 72 characters.' : 'Password must be at least 8 characters.') },
  { id: 'upper', label: 'An uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p), message: () => 'Password must contain an uppercase letter (A–Z).' },
  { id: 'lower', label: 'A lowercase letter (a–z)', test: (p) => /[a-z]/.test(p), message: () => 'Password must contain a lowercase letter (a–z).' },
  { id: 'digit', label: 'A digit (0–9)', test: (p) => /[0-9]/.test(p), message: () => 'Password must contain a digit (0–9).' },
  { id: 'special', label: 'A special character, e.g. ! @ # $ % ^ & *', test: (p) => /[^A-Za-z0-9\s]/.test(p), message: () => 'Password must contain a special character, e.g. ! @ # $ % ^ & *.' },
  { id: 'spaces', label: 'No space at the start or end', test: (p) => p === p.trim(), message: () => 'Password must not start or end with a space.' },
]

/** Messages for the rules this password breaks (empty array = acceptable). */
export function passwordProblems(password) {
  const p = String(password ?? '')
  return PASSWORD_RULES.filter((r) => !r.test(p)).map((r) => r.message(p))
}
