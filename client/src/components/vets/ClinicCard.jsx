/**
 * One clinic in the Vet Locator list: details, source, Call / Directions / Show route.
 *
 * Two kinds of clinic share this card:
 *   - our own clinics (MongoDB: OpenStreetMap imports and hand-checked entries), and
 *   - Google Places results (Google Map mode only, `clinic.google === true`).
 * Google cards follow Google's attribution rules: a visibly different card style, the exact
 * text "Google Maps" (styled per Google's guidelines, never translated or wrapped) inside the
 * card, and a link to the place on Google Maps.
 */
import { forwardRef } from 'react'
import { MapPin, Phone, Clock, Navigation, AlertTriangle, ExternalLink, CheckCircle2, Route, Star, X } from 'lucide-react'
import { SERVICE_LABEL, directionsUrl, telHref } from '../../utils/clinics'

const ClinicCard = forwardRef(function ClinicCard({ clinic: c, selected, onSelect, onRoute, routeActive, routeBusy }, ref) {
  const google = c.google === true
  return (
    <div ref={ref} onClick={() => onSelect(c.id)}
      className={`card cursor-pointer transition-all duration-150 hover:shadow-lg hover:border-sage
                  ${google ? 'clinic-card--google' : ''} ${selected ? 'ring-2 ring-dark border-dark' : ''}`}>
      <div className="flex items-start gap-3 mb-2">
        <div className="w-11 h-11 bg-cream-light rounded-xl flex items-center justify-center text-2xl shrink-0">{google ? '📍' : '🏥'}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm text-text-main leading-snug">{c.name}</h3>
            {c.distanceKm != null && (
              <span className="text-xs font-bold text-mid bg-cream-light px-2 py-1 rounded-full shrink-0">{c.distanceKm} km</span>
            )}
          </div>
          {c.area && <p className="text-xs text-text-muted mt-0.5">{c.area}</p>}
          {google && c.rating != null && (
            <p className="text-xs text-text-soft mt-0.5 flex items-center gap-1">
              <Star size={11} className="text-amber-500 fill-amber-500" /> {c.rating.toFixed(1)}
              <span className="text-text-muted">({c.ratingCount} Google reviews)</span>
            </p>
          )}
        </div>
      </div>

      {/* Where the data comes from */}
      {google ? null : c.verified ? (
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

      <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
        {c.phones[0] && (
          <a href={telHref(c.phones[0])}
            className="flex-1 min-w-[5.5rem] flex items-center justify-center gap-2 border border-dark text-dark text-sm font-semibold
                       py-2.5 rounded-xl hover:bg-cream transition-colors">
            <Phone size={14} /> Call
          </a>
        )}
        {onRoute && (
          <button type="button" onClick={() => onRoute(c)} disabled={routeBusy} aria-pressed={routeActive}
            className="flex-1 min-w-[5.5rem] flex items-center justify-center gap-2 border border-dark text-dark text-sm font-semibold
                       py-2.5 rounded-xl hover:bg-cream transition-colors disabled:opacity-60">
            {routeActive ? <X size={14} /> : <Route size={14} />} {routeBusy ? 'Finding…' : routeActive ? 'Hide route' : 'Show route'}
          </button>
        )}
        <a href={google ? c.googleMapsUrl : directionsUrl(c)} target="_blank" rel="noopener noreferrer"
          className="flex-1 min-w-[5.5rem] flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                     py-2.5 rounded-xl hover:bg-mid transition-colors">
          <Navigation size={14} /> {google ? 'Open in Google Maps' : 'Directions'}
        </a>
      </div>

      {google ? (
        <div className="mt-2 flex items-center justify-between gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
          <span className="google-maps-attribution" translate="no">Google Maps</span>
          <a href={directionsUrl(c)} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-mid">
            Directions <ExternalLink size={10} />
          </a>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-text-muted bg-cream-light rounded px-1.5 py-0.5">
            {c.osmData ? 'OpenStreetMap' : 'Our clinic list'}
          </span>
          <a href={c.source.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-mid">
            Source: {c.source.label} <ExternalLink size={10} />
          </a>
        </div>
      )}
    </div>
  )
})

export default ClinicCard
