/**
 * Medical disclaimer shown on every health page, with a link to the Vet Locator.
 */
import { Link } from 'react-router-dom'
import { Stethoscope, MapPin } from 'lucide-react'

export default function HealthDisclaimer({ compact = false }) {
  return (
    <div role="note"
      className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-blue-200 bg-blue-50
                  text-blue-900 ${compact ? 'px-4 py-3' : 'px-4 py-3.5'}`}>
      <Stethoscope size={18} className="shrink-0 hidden sm:block" />
      <p className="text-sm flex-1">
        <strong>General guidance only, not a substitute for a veterinarian.</strong>{' '}
        This information cannot diagnose your pet. If your pet is unwell, or in an emergency, contact a vet immediately.
      </p>
      <Link to="/vets"
        className="inline-flex items-center justify-center gap-1.5 bg-blue-700 text-white text-xs font-semibold
                   px-3 py-2 rounded-lg hover:bg-blue-800 transition-colors shrink-0">
        <MapPin size={13} /> Find a vet
      </Link>
    </div>
  )
}
