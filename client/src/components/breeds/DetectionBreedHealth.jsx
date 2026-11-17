/**
 * "Common health issues for <breed>" section shown right below a detection result.
 * Low-confidence results lead with mixed / local breed guidance.
 */
import { HeartPulse } from 'lucide-react'
import useBreedMatch from './useBreedMatch'
import BreedHealthSummary from './BreedHealthSummary'
import { Spinner } from '../ui/States'

export default function DetectionBreedHealth({ detection }) {
  const { status, profile, mixedProfile } = useBreedMatch({
    name: detection.breed,
    species: detection.species,
    lowConfidence: detection.lowConfidence,
  })

  if (status === 'error') return null
  const title = mixedProfile
    ? `Health guidance for a mixed or local ${detection.species}`
    : `Common health issues for ${profile?.name || detection.breed}`

  return (
    <div className="card mt-4">
      <h3 className="font-display text-base font-bold text-text-main mb-3 flex items-center gap-2">
        <HeartPulse size={17} className="text-mid" /> {status === 'ready' ? title : 'Breed health'}
      </h3>
      {status !== 'ready' ? (
        <div className="flex justify-center py-4"><Spinner size="sm" /></div>
      ) : (
        <BreedHealthSummary profile={profile} mixedProfile={mixedProfile} guessName={detection.breed} />
      )}
      <p className="text-[11px] text-text-muted mt-3">General guidance only, not a diagnosis. Your vet can advise on screening for your pet.</p>
    </div>
  )
}
