/**
 * Loads the breed profile (and, if needed, mixed/local guidance) for a breed name.
 * Returns { status: 'idle'|'loading'|'ready'|'error', profile, mixedProfile }.
 */
import { useEffect, useState } from 'react'
import { breedsApi } from '../../api/breeds'

export default function useBreedMatch({ name, slug, species, lowConfidence = false }) {
  const [state, setState] = useState({ status: 'idle', profile: null, mixedProfile: null })

  useEffect(() => {
    if (!species) return undefined
    let cancelled = false
    setState({ status: 'loading', profile: null, mixedProfile: null })
    // A linked slug is the most reliable; otherwise match the breed text
    const request = slug
      ? breedsApi.get(slug).then(({ breed }) => ({ profile: breed, mixedProfile: null }))
      : breedsApi.match({ name: name || '', species, lowConfidence })
    request
      .then((res) => { if (!cancelled) setState({ status: 'ready', ...res }) })
      .catch(() => { if (!cancelled) setState({ status: 'error', profile: null, mixedProfile: null }) })
    return () => { cancelled = true }
  }, [name, slug, species, lowConfidence])

  return state
}
