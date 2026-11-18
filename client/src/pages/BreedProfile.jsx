/**
 * Full breed profile page: /breeds/:slug
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Thermometer } from 'lucide-react'
import { breedsApi } from '../api/breeds'
import HealthDisclaimer from '../components/health/HealthDisclaimer'
import { LoadingState, ErrorState } from '../components/ui/States'
import { HEAT_LABEL, SIZE_LABEL, TIER_LABEL, formatLife, formatWeightRange } from '../utils/breeds'
import { PET_TYPE_EMOJI } from '../utils/pets'
import usePageTitle from '../hooks/usePageTitle'

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

function Fact({ label, value }) {
  if (!value) return null
  return (
    <div className="bg-cream-light rounded-xl p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">{label}</p>
      <p className="text-sm font-bold text-text-main">{value}</p>
    </div>
  )
}

export default function BreedProfile() {
  const { slug } = useParams()
  const [breed, setBreed] = useState(null)
  const [status, setStatus] = useState('loading')
  usePageTitle(breed?.name || 'Breed Health')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const { breed } = await breedsApi.get(slug)
      setBreed(breed)
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus(err.status === 404 ? 'notfound' : 'error')
    }
  }, [slug])

  useEffect(() => { load(); window.scrollTo(0, 0) }, [load])

  const heat = breed && HEAT_LABEL[breed.care.heatTolerance]

  return (
    <div className="p-4 sm:p-7 max-w-5xl">
      <Link to="/breeds" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-dark mb-4">
        <ArrowLeft size={15} /> All breeds
      </Link>

      {status === 'loading' && <LoadingState label="Loading breed profile…" />}
      {status === 'error' && <ErrorState message={error} onRetry={load} />}
      {status === 'notfound' && (
        <div className="card text-center py-12">
          <p className="font-semibold text-text-main">Breed profile not found</p>
          <Link to="/breeds" className="text-sm text-mid font-semibold mt-2 inline-block">Browse all breeds →</Link>
        </div>
      )}

      {status === 'ready' && breed && (
        <div className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <span className="tag bg-cream text-text-soft">{PET_TYPE_EMOJI[breed.species]} {breed.species === 'dog' ? 'Dog' : 'Cat'}</span>
              <span className="tag bg-cream-light text-text-soft">{TIER_LABEL[breed.tier]}</span>
              {!breed.detectable && !breed.isMixed && <span className="tag bg-blue-100 text-blue-700">Not detectable by AI: choose manually</span>}
              {heat && <span className={`tag ${heat.cls}`}><Thermometer size={11} className="mr-1" />{heat.text}</span>}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-main">{breed.name}</h1>
            {breed.overview && <p className="text-sm sm:text-base text-text-soft mt-2 leading-relaxed">{breed.overview}</p>}
          </div>

          <HealthDisclaimer compact />

          {(breed.sizeGroup || breed.weightKg || breed.lifeExpectancyYears) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Fact label="Size group" value={SIZE_LABEL[breed.sizeGroup]} />
              <Fact label="Typical adult weight" value={formatWeightRange(breed.weightKg)} />
              <Fact label="Life expectancy" value={formatLife(breed.lifeExpectancyYears)} />
            </div>
          )}
          {breed.weightNote && <p className="text-xs text-text-muted -mt-2">{breed.weightNote}</p>}

          {(breed.note || breed.generalGuidanceOnly) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {breed.note || 'No reliable breed-specific health data exists; the guidance below is general.'}
            </div>
          )}

          {/* Health issues */}
          <div className="card">
            <h2 className="font-display text-lg font-bold text-text-main mb-3">
              {breed.isMixed ? 'Main health points' : breed.generalGuidanceOnly ? 'General health risks for similar dogs' : 'Common health issues'}
            </h2>
            {breed.healthIssues.length === 0 ? (
              <p className="text-sm text-text-muted">
                No breed-specific health issues are listed.{' '}
                <Link to={`/health?species=${breed.species}`} className="font-semibold text-mid">See the general {breed.species} health guide →</Link>
              </p>
            ) : (
              <div className="space-y-3">
                {breed.healthIssues.map((i) => (
                  <div key={i.name} className="border border-border rounded-xl p-4">
                    <h3 className="font-semibold text-text-main">{i.name}</h3>
                    <p className="text-sm text-text-soft mt-1">{i.explanation}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                      {i.earlySigns.length > 0 && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-text-soft mb-1">🔴 Early signs</p>
                          <ul className="space-y-1">{i.earlySigns.map((s) => <li key={s} className="text-xs text-text-soft">• {s}</li>)}</ul>
                        </div>
                      )}
                      {i.prevention.length > 0 && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-text-soft mb-1">🛡️ Prevention & screening</p>
                          <ul className="space-y-1">{i.prevention.map((s) => <li key={s} className="text-xs text-text-soft">• {s}</li>)}</ul>
                        </div>
                      )}
                    </div>
                    {i.healthGuideSlug && (
                      <Link to={`/health/${i.healthGuideSlug}`} className="text-xs font-semibold text-mid hover:text-dark mt-2 inline-block">
                        Read the related health guide →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Care */}
          {(breed.care.coat || breed.care.exercise || breed.care.heatNote) && (
            <div className="card">
              <h2 className="font-display text-lg font-bold text-text-main mb-3">Care notes</h2>
              <dl className="space-y-2 text-sm">
                {breed.care.coat && <div><dt className="font-semibold text-text-main inline">Coat: </dt><dd className="inline text-text-soft">{breed.care.coat}</dd></div>}
                {breed.care.exercise && <div><dt className="font-semibold text-text-main inline">Exercise: </dt><dd className="inline text-text-soft">{breed.care.exercise}</dd></div>}
                {breed.care.heatNote && (
                  <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 mt-2">
                    <dt className="font-semibold text-orange-900 inline">🌡️ Lahore summer: </dt><dd className="inline text-orange-900">{breed.care.heatNote}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {breed.dietNotes.length > 0 && (
            <div className="card">
              <h2 className="font-display text-lg font-bold text-text-main mb-2">Diet notes</h2>
              <ul className="space-y-1">{breed.dietNotes.map((n) => <li key={n} className="text-sm text-text-soft">• {n}</li>)}</ul>
              <Link to="/diet" className="text-sm font-semibold text-mid hover:text-dark mt-2 inline-block">Create a diet plan →</Link>
            </div>
          )}

          <div className="card">
            <h2 className="font-display text-sm font-bold text-text-main mb-2">Sources</h2>
            <ul className="space-y-1 mb-3">
              {breed.sources.map((s) => (
                <li key={s.title} className="text-sm">
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-mid hover:text-dark inline-flex items-center gap-1">
                      {s.title} <ExternalLink size={12} />
                    </a>
                  ) : <span className="text-text-soft">{s.title}</span>}
                </li>
              ))}
            </ul>
            <p className="text-xs text-text-muted">
              Last reviewed: {formatDate(breed.lastReviewed)}{breed.reviewedBy && <> · Reviewed by {breed.reviewedBy}</>}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
