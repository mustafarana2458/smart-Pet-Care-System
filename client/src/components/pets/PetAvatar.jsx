/**
 * Pet photo, or the dog/cat emoji when there is no photo (or it fails to load).
 */
import { useState } from 'react'
import { assetUrl } from '../../api/http'
import { PET_TYPE_EMOJI } from '../../utils/pets'

const SIZES = {
  sm: 'w-9 h-9 rounded-lg text-lg',
  md: 'w-10 h-10 rounded-xl text-xl',
  xl: 'w-28 h-28 rounded-full text-5xl border-4 border-border',
}

export default function PetAvatar({ pet, size = 'md', className = '' }) {
  const src = assetUrl(pet?.photoUrl)
  // Remember which URL failed, so switching to another pet resets the fallback
  const [brokenSrc, setBrokenSrc] = useState(null)
  const broken = brokenSrc === src
  const base = `${SIZES[size]} shrink-0 overflow-hidden flex items-center justify-center bg-cream-light ${className}`

  if (src && !broken) {
    return (
      <div className={base}>
        <img src={src} alt={pet.name} className="w-full h-full object-cover" onError={() => setBrokenSrc(src)} />
      </div>
    )
  }
  return <div className={base} aria-hidden="true">{PET_TYPE_EMOJI[pet?.type] || '🐾'}</div>
}
