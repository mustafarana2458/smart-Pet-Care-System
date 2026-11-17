/**
 * One clinic in the list: details, unverified badge, Call and Directions buttons.
 */
import { forwardRef } from 'react'
import { MapPin, Phone, Clock, Navigation, AlertTriangle, ExternalLink, CheckCircle2 } from 'lucide-react'
import { SERVICE_LABEL, directionsUrl, telHref } from '../../utils/clinics'

const ClinicCard = forwardRef(function ClinicCard({ clinic: c, selected, onSelect }, ref) {
  return (
    <div ref={ref} onClick={() => onSelect(c.id)}
      className={`card cursor-pointer transition-all duration-150 hover:shadow-lg hover:border-sage
                  ${selected ? 'ring-2 ring-dark border-dark' : ''}`}>
      <div className="flex items-start gap-3 mb-2">
        <div className="w-11 h-11 bg-cream-light rounded-xl flex items-center justify-center text-2xl shrink-0">🏥</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm text-text-main leading-snug">{c.name}</h3>
            {c.distanceKm != null && (
              <span className="text-xs font-bold text-mid bg-cream-light px-2 py-1 rounded-full shrink-0">{c.distanceKm} km</span>
            )}
          </div>
          <p className="text-xs text-text-muted mt-0.5">{c.area}</p>
        </div>
      </div>

      {/* Verification status */}
      {c.verified ? (
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-50 rounded-full px-2 py-0.5 mb-2">
          <CheckCircle2 size={12} /> Verified
        </p>
      ) : (
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 mb-2">
          <AlertTriangle size={12} /> Unverified: call to confirm before visiting
        </p>
      )}

      <div className="space-y-1 text-xs text-text-soft mb-3">
        <p className="flex items-start gap-2">
          <MapPin size={12} className="text-sage shrink-0 mt-0.5" />
          <span>
            {c.address}
            {c.locationPrecision === 'approximate' && <span className="text-text-muted"> (approximate location on map)</span>}
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Clock size={12} className="text-sage shrink-0 mt-0.5" />
          <span>{c.timings || 'Timings not listed'}</span>
        </p>
        <p className="flex items-start gap-2">
          <Phone size={12} className="text-sage shrink-0 mt-0.5" />
          <span>{c.phones.length ? c.phones.join(' · ') : 'Phone not listed'}</span>
        </p>
      </div>

      {(c.services.length > 0 || c.open24h) && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {c.open24h && <span className="text-[11px] font-semibold px-2.5 py-1 bg-red-50 text-red-700 rounded-full">24/7</span>}
          {c.services.map((s) => (
            <span key={s} className="text-[11px] font-medium px-2.5 py-1 bg-cream-light rounded-full text-text-soft">{SERVICE_LABEL[s]}</span>
          ))}
        </div>
      )}

      {c.notes && <p className="text-[11px] text-text-muted mb-3">{c.notes}</p>}

      <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        {c.phones[0] && (
          <a href={telHref(c.phones[0])}
            className="flex-1 flex items-center justify-center gap-2 border border-dark text-dark text-sm font-semibold
                       py-2.5 rounded-xl hover:bg-cream transition-colors">
            <Phone size={14} /> Call
          </a>
        )}
        <a href={directionsUrl(c)} target="_blank" rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                     py-2.5 rounded-xl hover:bg-mid transition-colors">
          <Navigation size={14} /> Directions
        </a>
      </div>

      <a href={c.source.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
        className="mt-2 inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-mid">
        Source: {c.source.label} <ExternalLink size={10} />
      </a>
    </div>
  )
})

export default ClinicCard
