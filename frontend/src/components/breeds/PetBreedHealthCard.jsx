/**
 * "Breed health" card on the Pet Profile. Uses the pet's linked breed profile, matches the
 * breed text, or falls back to mixed / general guidance with a prompt to set the breed.
 */
import { HeartPulse } from 'lucide-react'
import useBreedMatch from './useBreedMatch'
import BreedHealthSummary from './BreedHealthSummary'
import { Spinner } from '../ui/States'
import { DISCLAIMER_TEXT } from '../health/HealthDisclaimer'

export default function PetBreedHealthCard({ pet, onEditBreed }) {
  const { status, profile, mixedProfile } = useBreedMatch({ slug: pet.breedSlug, name: pet.breed, species: pet.type })
  if (status === 'error') return null

  const noBreed = !pet.breed
  const unmatched = pet.breed && !profile

  return (
    <div className="card">
      <h3 className="font-display text-base font-bold text-text-main mb-3 flex items-center gap-2">
        <HeartPulse size={17} className="text-mid" /> Breed health
        {profile && !profile.isMixed && <span className="text-sm font-normal text-text-muted">· {profile.name}</span>}
      </h3>

      {status !== 'ready' ? (
        <div className="flex justify-center py-4"><Spinner size="sm" /></div>
      ) : (
        <>
          {(noBreed || unmatched) && (
            <p className="text-sm text-text-soft mb-3">
              {noBreed
                ? `No breed is set for ${pet.name}, so general guidance is shown.`
                : `We don't have a profile for "${pet.breed}" yet, so general guidance is shown.`}{' '}
              <button onClick={onEditBreed} className="font-semibold text-mid hover:text-dark">Set breed</button>
            </p>
          )}
          <BreedHealthSummary profile={profile?.isMixed ? null : profile} mixedProfile={profile?.isMixed ? profile : mixedProfile} />
        </>
      )}
      <p className="text-[11px] text-text-muted mt-3">{DISCLAIMER_TEXT}</p>
    </div>
  )
}
