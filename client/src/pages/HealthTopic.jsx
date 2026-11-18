/**
 * One health topic: symptoms, causes, prevention, first aid, what a vet does,
 * urgent signs, vaccination schedule, Pakistan note, sources and review info.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, AlertOctagon, Users, MapPin, ExternalLink } from 'lucide-react'
import { healthApi } from '../api/healthGuides'
import HealthDisclaimer from '../components/health/HealthDisclaimer'
import { LoadingState, ErrorState } from '../components/ui/States'
import { CATEGORY_BY_ID, SEVERITY } from '../utils/health'
import { PET_TYPE_LABEL } from '../utils/pets'
import usePageTitle from '../hooks/usePageTitle'

function Section({ title, items, icon }) {
  if (!items?.length) return null
  return (
    <div className="card">
      <h2 className="font-display text-base font-bold text-text-main mb-3">{icon} {title}</h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="text-sm text-text-soft flex items-start gap-2">
            <span className="text-mid mt-0.5">•</span><span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

export default function HealthTopic() {
  const { slug } = useParams()
  const [guide, setGuide] = useState(null)
  const [status, setStatus] = useState('loading')
  usePageTitle(guide?.title || 'Health Guide')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const { guide } = await healthApi.get(slug)
      setGuide(guide)
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus(err.status === 404 ? 'notfound' : 'error')
    }
  }, [slug])

  useEffect(() => { load(); window.scrollTo(0, 0) }, [load])

  return (
    <div className="p-4 sm:p-7 max-w-5xl">
      <Link to="/health" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-dark mb-4">
        <ArrowLeft size={15} /> Back to Health Guide
      </Link>

      {status === 'loading' && <LoadingState label="Loading topic…" />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}
      {status === 'notfound' && (
        <div className="card text-center py-12">
          <p className="font-semibold text-text-main">Topic not found</p>
          <Link to="/health" className="text-sm text-mid font-semibold mt-2 inline-block">Browse all health topics →</Link>
        </div>
      )}

      {status === 'ready' && guide && (
        <div className="space-y-4">
          {/* Header */}
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <span className="tag bg-cream text-text-soft">
                {CATEGORY_BY_ID[guide.category].emoji} {CATEGORY_BY_ID[guide.category].label}
              </span>
              <span className={`tag ${SEVERITY[guide.severity].cls}`}>{SEVERITY[guide.severity].label}</span>
              <span className="tag bg-cream-light text-text-soft">
                For {guide.species.map((s) => `${PET_TYPE_LABEL[s].toLowerCase()}s`).join(' & ')}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-main">{guide.title}</h1>
            <p className="text-sm sm:text-base text-text-soft mt-2 leading-relaxed">{guide.summary}</p>
          </div>

          <HealthDisclaimer compact />

          {/* Urgent signs */}
          {guide.urgentSigns.length > 0 && (
            <div role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-4 sm:p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-red-700 mb-2">
                <AlertOctagon size={18} /> See a vet immediately if…
              </h2>
              <ul className="space-y-1.5 mb-3">
                {guide.urgentSigns.map((s) => (
                  <li key={s} className="text-sm text-red-800 flex gap-2"><span>•</span><span>{s}</span></li>
                ))}
              </ul>
              <Link to={guide.severity === 'emergency' ? '/vets?service=emergency' : '/vets'}
                className="inline-flex items-center gap-1.5 bg-red-600 text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-red-700">
                <MapPin size={13} /> Find the nearest vet
              </Link>
            </div>
          )}

          {/* Zoonotic warning */}
          {guide.zoonotic && (
            <div className="flex items-start gap-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-purple-900">
              <Users size={18} className="shrink-0 mt-0.5" />
              <p className="text-sm"><strong>Can spread to people.</strong> {guide.zoonoticNote}</p>
            </div>
          )}

          {/* First aid comes before the details because it is time-critical */}
          <Section title="First steps (while getting to a vet)" icon="🩺" items={guide.firstAid} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Section title="Signs & symptoms" icon="🔴" items={guide.symptoms} />
            <Section title="Causes & how it spreads" icon="⚡" items={guide.causes} />
            <Section title="Prevention" icon="🛡️" items={guide.prevention} />
            <Section title="What a vet usually does" icon="💊" items={guide.vetCare} />
          </div>

          {/* Vaccination schedule */}
          {guide.schedule.length > 0 && (
            <div className="card overflow-x-auto">
              <h2 className="font-display text-base font-bold text-text-main mb-3">💉 Recommended schedule</h2>
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-text-muted border-b border-border">
                    <th className="py-2 pr-3">Age</th><th className="py-2 pr-3">Vaccines</th><th className="py-2">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.schedule.map((r) => (
                    <tr key={r.age} className="border-b border-border last:border-b-0 align-top">
                      <td className="py-2.5 pr-3 font-semibold text-text-main whitespace-nowrap">{r.age}</td>
                      <td className="py-2.5 pr-3 text-text-soft">{r.vaccines}</td>
                      <td className="py-2.5 text-text-muted text-xs">{r.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-text-muted mt-3">Your vet may adjust this schedule for your pet’s age, health and lifestyle.</p>
            </div>
          )}

          <Section title="Tips" icon="✅" items={guide.tips} />

          {guide.pakistanNote && (
            <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-green-900">
              <p className="text-sm"><strong>🇵🇰 In Pakistan:</strong> {guide.pakistanNote}</p>
            </div>
          )}

          {/* Sources & review */}
          <div className="card">
            <h2 className="font-display text-sm font-bold text-text-main mb-2">Sources</h2>
            <ul className="space-y-1 mb-3">
              {guide.sources.map((s) => (
                <li key={s.url + s.title}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-mid hover:text-dark inline-flex items-center gap-1">
                    {s.title} <ExternalLink size={12} />
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-xs text-text-muted">
              Last reviewed: {formatDate(guide.lastReviewed)}
              {guide.reviewedBy && <> · Reviewed by {guide.reviewedBy}</>}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
