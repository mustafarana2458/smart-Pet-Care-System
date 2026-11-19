/**
 * Month-based alerts for Pakistan (heat in summer, ticks/leptospirosis in the monsoon).
 * Renders nothing outside those seasons.
 */
import { Link } from 'react-router-dom'
import { CalendarClock } from 'lucide-react'
import { currentSeasonalAlerts } from '../../utils/health'

const TOPIC_TITLES = {
  'heat-stroke': 'Heat stroke',
  'summer-and-travel-care': 'Summer care',
  'tick-fever': 'Tick fever',
  leptospirosis: 'Leptospirosis',
  'fleas-and-ticks': 'Fleas & ticks',
}

/** Development only: preview another month with /health?month=7 (ignored in production builds). */
function previewDate() {
  if (!import.meta.env.DEV) return new Date()
  const m = Number(new URLSearchParams(window.location.search).get('month'))
  return m >= 1 && m <= 12 ? new Date(new Date().getFullYear(), m - 1, 15) : new Date()
}

export default function SeasonalAlert() {
  const alerts = currentSeasonalAlerts(previewDate())
  if (!alerts.length) return null
  return (
    <div className="space-y-3">
      {alerts.map((a) => (
        <div key={a.id} className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
          <div className="flex items-start gap-3">
            <CalendarClock size={18} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold">{a.title}</p>
              <p className="text-sm">{a.text}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {a.slugs.map((slug) => (
                  <Link key={slug} to={`/health/${slug}`}
                    className="text-xs font-semibold bg-parchment/70 border border-amber-200 rounded-full px-3 py-1 hover:bg-parchment">
                    {TOPIC_TITLES[slug] || slug} →
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
