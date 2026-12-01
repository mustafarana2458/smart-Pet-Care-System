/**
 * "Health tips for <pet>": 3 key topics chosen from the pet's type, age and gender
 * (see utils/health.js), shown on the Pet Profile page.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { HeartPulse } from 'lucide-react'
import { healthApi } from '../../api/healthGuides'
import { CATEGORY_BY_ID, recommendedTopicsForPet } from '../../utils/health'
import { Spinner } from '../ui/States'
import { DISCLAIMER_TEXT } from './HealthDisclaimer'

export default function PetHealthTips({ pet }) {
  const [topics, setTopics] = useState(null)
  const [failed, setFailed] = useState(false)
  const slugs = recommendedTopicsForPet(pet)
  const key = slugs.join(',')

  useEffect(() => {
    let cancelled = false
    setTopics(null)
    setFailed(false)
    healthApi.list({ slugs: key.split(',') })
      .then(({ guides }) => {
        // keep the recommended order
        if (!cancelled) setTopics(key.split(',').map((s) => guides.find((g) => g.slug === s)).filter(Boolean))
      })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [key])

  if (failed || (topics && topics.length === 0)) return null

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-base font-bold text-text-main flex items-center gap-2">
          <HeartPulse size={17} className="text-mid" /> Health tips for {pet.name}
        </h3>
        <Link to={`/health?species=${pet.type}`} className="text-xs font-semibold text-mid hover:text-dark shrink-0">
          All {pet.type} topics →
        </Link>
      </div>
      {!topics ? (
        <div className="flex justify-center py-4"><Spinner size="sm" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {topics.map((t) => (
            <Link key={t.slug} to={`/health/${t.slug}`}
              className="bg-cream-light rounded-xl p-3 hover:bg-cream transition-colors">
              <p className="text-lg mb-1">{CATEGORY_BY_ID[t.category]?.emoji}</p>
              <p className="text-sm font-semibold text-text-main leading-snug">{t.title}</p>
            </Link>
          ))}
        </div>
      )}
      <p className="text-[11px] text-text-muted mt-3">{DISCLAIMER_TEXT}</p>
    </div>
  )
}
