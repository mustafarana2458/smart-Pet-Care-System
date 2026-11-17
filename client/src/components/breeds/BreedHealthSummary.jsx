/**
 * Compact breed-health block used on the Breed Detection result and the Pet Profile.
 * Shows the breed's key health issues, or mixed/local guidance, with links to the full
 * breed page and the related Health Guide topics.
 *
 * Props: profile (breed profile or null), mixedProfile (shown for mixed/low-confidence),
 *        species, maxIssues, guessName (best-guess breed name for low-confidence results)
 */
import { Link } from 'react-router-dom'
import { ArrowRight, Info, Thermometer } from 'lucide-react'
import { HEAT_LABEL, formatLife, formatWeightRange } from '../../utils/breeds'

function IssueList({ issues, max }) {
  if (!issues?.length) return null
  return (
    <ul className="space-y-2.5">
      {issues.slice(0, max).map((i) => (
        <li key={i.name} className="bg-cream-light rounded-xl p-3">
          <p className="text-sm font-semibold text-text-main">{i.name}</p>
          <p className="text-xs text-text-soft mt-0.5">{i.explanation}</p>
          {i.earlySigns?.length > 0 && (
            <p className="text-xs text-text-muted mt-1"><strong>Watch for:</strong> {i.earlySigns.join('; ')}</p>
          )}
          {i.healthGuideSlug && (
            <Link to={`/health/${i.healthGuideSlug}`} className="text-xs font-semibold text-mid hover:text-dark mt-1 inline-block">
              Read the health guide →
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}

export default function BreedHealthSummary({ profile, mixedProfile, guessName, maxIssues = 3 }) {
  // Low-confidence / mixed results: lead with the mixed guidance
  if (mixedProfile) {
    return (
      <div className="space-y-3">
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          <Info size={16} className="shrink-0 mt-0.5" />
          <span>
            Mixed and local breeds are often healthier thanks to wider genetic diversity, but they still need
            vaccination, deworming and parasite control.
          </span>
        </div>
        <IssueList issues={mixedProfile.healthIssues} max={maxIssues} />
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Link to={`/breeds/${mixedProfile.slug}`} className="text-sm font-semibold text-mid hover:text-dark inline-flex items-center gap-1">
            {mixedProfile.name} guidance <ArrowRight size={14} />
          </Link>
          {profile && !profile.isMixed && (
            <Link to={`/breeds/${profile.slug}`} className="text-sm text-text-soft hover:text-dark inline-flex items-center gap-1">
              If it is a {guessName || profile.name}: see breed profile <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    )
  }

  if (!profile) return null

  const weight = formatWeightRange(profile.weightKg)
  const lifeText = formatLife(profile.lifeExpectancyYears)
  const heat = HEAT_LABEL[profile.care?.heatTolerance]

  return (
    <div className="space-y-3">
      {(weight || lifeText || heat) && (
        <div className="flex flex-wrap gap-2 text-xs">
          {weight && <span className="tag bg-cream-light text-text-soft">⚖️ {weight}</span>}
          {lifeText && <span className="tag bg-cream-light text-text-soft">⏳ {lifeText}</span>}
          {heat && <span className={`tag ${heat.cls}`}><Thermometer size={11} className="mr-1" />{heat.text}</span>}
        </div>
      )}

      {profile.generalGuidanceOnly && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          No reliable breed-specific health data exists for this breed; the points below are general guidance for similar dogs.
        </p>
      )}

      {profile.healthIssues.length > 0 ? (
        <IssueList issues={profile.healthIssues} max={maxIssues} />
      ) : (
        <p className="text-sm text-text-muted">
          {profile.note || 'No breed-specific health issues are listed for this breed.'}{' '}
          <Link to={`/health?species=${profile.species}`} className="font-semibold text-mid">General {profile.species} health guide →</Link>
        </p>
      )}

      <Link to={`/breeds/${profile.slug}`} className="text-sm font-semibold text-mid hover:text-dark inline-flex items-center gap-1">
        Full {profile.name} profile{profile.healthIssues.length > maxIssues && ` (${profile.healthIssues.length} issues)`} <ArrowRight size={14} />
      </Link>
    </div>
  )
}
