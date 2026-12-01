/**
 * Disclaimer shown on every health, breed health and diet screen and in the diet printout
 * (supervisor SRS FR-5.2), with a "Find a vet" link to the Vet Locator (hidden on paper).
 * The wording is fixed by the client: change it only here (and in the backend's
 * services/diet/foodGuide.js DIET_DISCLAIMER, which the API returns with diet plans).
 */
import { Link } from 'react-router-dom'
import { Stethoscope, MapPin } from 'lucide-react'

export const DISCLAIMER_TEXT =
  'This information is for general awareness and does not constitute veterinary diagnosis or treatment.'

export default function HealthDisclaimer({ compact = false }) {
  return (
    <div role="note"
      className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-blue-200 bg-blue-50
                  text-blue-900 ${compact ? 'px-4 py-3' : 'px-4 py-3.5'}`}>
      <Stethoscope size={18} className="shrink-0 hidden sm:block" />
      <p className="text-sm flex-1 font-medium">{DISCLAIMER_TEXT}</p>
      <Link to="/vets"
        className="no-print inline-flex items-center justify-center gap-1.5 bg-blue-700 text-white text-xs font-semibold
                   px-3 py-2 rounded-lg hover:bg-blue-800 transition-colors shrink-0">
        <MapPin size={13} /> Find a vet
      </Link>
    </div>
  )
}
