/**
 * "Update existing pet": pick one of the user's pets and set its type + breed
 * from a detection result.
 */
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { petsApi } from '../../api/pets'
import { detectionsApi } from '../../api/detections'
import PetAvatar from '../pets/PetAvatar'
import { FormAlert } from '../auth/AuthLayout'
import { Spinner } from '../ui/States'
import { PET_TYPE_LABEL } from '../../utils/pets'

export default function ApplyToPetDialog({ detection, onClose, onApplied, onCreateInstead }) {
  const [pets, setPets] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    petsApi.list()
      .then(({ pets }) => {
        setPets(pets)
        // Pre-select the first pet of the detected type, if any
        setSelectedId((pets.find((p) => p.type === detection.species) || pets[0])?.id ?? null)
      })
      .catch((err) => setError(err.message))
  }, [detection.species])

  const selected = pets?.find((p) => p.id === selectedId)
  const typeChanges = selected && selected.type !== detection.species

  const apply = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await detectionsApi.applyToPet(detection.id, selectedId)
      onApplied(res)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 sm:p-4"
      onClick={() => !saving && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="apply-title" onClick={(e) => e.stopPropagation()}
        className="bg-parchment sm:rounded-2xl rounded-t-2xl border border-border shadow-lg w-full max-w-md
                   max-h-[90vh] overflow-y-auto p-5 sm:p-6">
        <div className="flex items-center justify-between mb-2">
          <h2 id="apply-title" className="font-display text-lg font-bold text-text-main">Update an existing pet</h2>
          <button onClick={onClose} disabled={saving} aria-label="Close" className="text-text-muted hover:text-text-main">
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-text-muted mb-4">
          The selected pet's type and breed will be set to <strong>{PET_TYPE_LABEL[detection.species]}</strong>,{' '}
          <strong>{detection.breed}</strong>.
        </p>

        <FormAlert message={error} />

        {pets === null && !error && <div className="flex justify-center py-8"><Spinner /></div>}

        {pets?.length === 0 && (
          <div className="text-center py-6">
            <p className="text-sm text-text-soft mb-4">You don't have any pets yet.</p>
            <button onClick={onCreateInstead} className="bg-dark text-cream text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-mid">
              Create a pet profile instead
            </button>
          </div>
        )}

        {pets?.length > 0 && (
          <>
            <div className="space-y-1.5 max-h-72 overflow-y-auto" role="radiogroup">
              {pets.map((p) => (
                <label key={p.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition-colors
                              ${selectedId === p.id ? 'border-dark bg-cream-light' : 'border-border hover:bg-cream-light'}`}>
                  <input type="radio" name="pet" className="accent-dark" checked={selectedId === p.id}
                    onChange={() => setSelectedId(p.id)} />
                  <PetAvatar pet={p} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-text-main truncate">{p.name}</span>
                    <span className="block text-xs text-text-muted truncate">
                      {PET_TYPE_LABEL[p.type]} · {p.breed || 'Breed not set'}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {typeChanges && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                {selected.name} is saved as a {PET_TYPE_LABEL[selected.type].toLowerCase()}; this will change it
                to a {PET_TYPE_LABEL[detection.species].toLowerCase()}.
              </p>
            )}
            <div className="flex gap-3 mt-5">
              <button onClick={onClose} disabled={saving} className="flex-1 btn-outline">Cancel</button>
              <button onClick={apply} disabled={saving || !selectedId}
                className="flex-1 flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                           py-2.5 rounded-xl hover:bg-mid transition-colors disabled:opacity-70">
                {saving && <Spinner size="sm" className="border-cream border-t-transparent" />}
                {saving ? 'Updating…' : 'Update pet'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
