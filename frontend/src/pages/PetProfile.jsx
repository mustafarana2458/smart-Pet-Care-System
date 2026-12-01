/**
 * Pet Profile Manager: list, view, add, edit and delete the signed-in user's pets.
 * `/pets?id=<petId>` opens a specific pet (used by the dashboard).
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { petsApi } from '../api/pets'
import PetAvatar from '../components/pets/PetAvatar'
import PetFormModal from '../components/pets/PetFormModal'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import PetHealthTips from '../components/health/PetHealthTips'
import PetBreedHealthCard from '../components/breeds/PetBreedHealthCard'
import LatestDietCard from '../components/diet/LatestDietCard'
import { LoadingState, ErrorState, EmptyState } from '../components/ui/States'
import { formatAge, formatWeight, GENDER_LABEL, PET_TYPE_LABEL, ACTIVITY_LABEL } from '../utils/pets'
import usePageTitle from '../hooks/usePageTitle'

export default function PetProfile() {
  usePageTitle('Pet Profile')
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = searchParams.get('id')

  const [pets, setPets] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingPet, setEditingPet] = useState(null)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const { pets } = await petsApi.list()
      setPets(pets)
      setStatus('ready')
    } catch (err) {
      setLoadError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Selected pet comes from the URL; fall back to the first pet
  const selected = pets.find((p) => p.id === selectedId) || pets[0] || null
  const select = (id) => setSearchParams(id ? { id } : {}, { replace: true })

  const openAdd = () => { setEditingPet(null); setFormOpen(true) }
  const openEdit = (pet) => { setEditingPet(pet); setFormOpen(true) }
  const closeForm = useCallback(() => setFormOpen(false), [])

  const handleSaved = (saved) => {
    setPets((prev) => {
      const exists = prev.some((p) => p.id === saved.id)
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
    })
    select(saved.id)
    setFormOpen(false)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError('')
    try {
      await petsApi.remove(deleteTarget.id)
      const remaining = pets.filter((p) => p.id !== deleteTarget.id)
      setPets(remaining)
      select(remaining[0]?.id)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const cancelDelete = useCallback(() => { setDeleteTarget(null); setDeleteError('') }, [])

  return (
    <div className="p-4 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-main">Pet Profile Manager</h1>
          <p className="text-sm text-text-muted mt-0.5">Manage all your pets' information in one place.</p>
        </div>
        {pets.length > 0 && (
          <button onClick={openAdd}
            className="flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                       px-4 py-2.5 rounded-xl hover:bg-mid transition-colors">
            <Plus size={15} /> Add New Pet
          </button>
        )}
      </div>

      {status === 'loading' && <LoadingState label="Loading your pets…" />}
      {status === 'error' && <ErrorState message={loadError} onRetry={load} />}

      {status === 'ready' && pets.length === 0 && (
        <EmptyState
          title="No pets yet"
          description="Add your first pet to keep their details, photo and notes in one place."
          action={
            <button onClick={openAdd}
              className="flex items-center gap-2 bg-dark text-cream text-sm font-semibold
                         px-5 py-2.5 rounded-xl hover:bg-mid transition-colors">
              <Plus size={15} /> Add your first pet
            </button>
          }
        />
      )}

      {status === 'ready' && pets.length > 0 && selected && (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">
          {/* Pet List */}
          <div className="card">
            <p className="font-display font-bold text-sm text-text-main mb-3">My Pets ({pets.length})</p>
            <div className="stagger space-y-1 max-h-72 lg:max-h-none overflow-y-auto">
              {pets.map((pet) => {
                const active = selected.id === pet.id
                return (
                  <button key={pet.id} onClick={() => select(pet.id)}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all
                                ${active ? 'bg-dark text-cream' : 'hover:bg-cream-light'}`}>
                    <PetAvatar pet={pet} size="sm" />
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold truncate ${active ? 'text-cream' : 'text-text-main'}`}>{pet.name}</p>
                      <p className={`text-xs truncate ${active ? 'text-cream/70' : 'text-text-muted'}`}>
                        {pet.breed || PET_TYPE_LABEL[pet.type]}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
            <button onClick={openAdd}
              className="mt-3 w-full border-2 border-dashed border-border rounded-xl p-3 text-center
                         text-text-muted text-xs hover:border-sage hover:text-sage transition-colors">
              <Plus size={16} className="mx-auto mb-1" /><span>Add New Pet</span>
            </button>
          </div>

          {/* Detail */}
          <div className="space-y-4 min-w-0">
            <div className="card text-center">
              <PetAvatar pet={selected} size="xl" className="mx-auto mb-4" />
              <h2 className="font-display text-2xl font-bold text-text-main break-words">{selected.name}</h2>
              <p className="text-sm text-text-muted mt-1 mb-4">{selected.breed || 'Breed not set'}</p>
              <div className="flex justify-center gap-2 flex-wrap mb-5">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                  🐾 {PET_TYPE_LABEL[selected.type]}
                </span>
                {selected.neutered !== 'unknown' && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                    {selected.neutered === 'yes' ? 'Neutered' : 'Not neutered'}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                  {ACTIVITY_LABEL[selected.activityLevel]?.split(' (')[0]} activity
                </span>
                {selected.gender !== 'unknown' && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-cream-light rounded-full text-xs font-medium text-text-soft">
                    {selected.gender === 'male' ? '♂️' : '♀️'} {GENDER_LABEL[selected.gender]}
                  </span>
                )}
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
                {[
                  ['Age', formatAge(selected.age)],
                  ['Weight', formatWeight(selected.weightKg)],
                  ['Type', PET_TYPE_LABEL[selected.type]],
                  ['Gender', GENDER_LABEL[selected.gender]],
                ].map(([k, v]) => (
                  <div key={k} className="bg-cream-light rounded-xl p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">{k}</p>
                    <p className="text-sm font-bold text-text-main">{v}</p>
                  </div>
                ))}
              </div>

              {selected.notes && (
                <div className="bg-cream-light rounded-xl p-3 mt-3 text-left">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">Notes</p>
                  <p className="text-sm text-text-soft whitespace-pre-line break-words">{selected.notes}</p>
                </div>
              )}

              <div className="flex gap-3 mt-5">
                <button onClick={() => openEdit(selected)}
                  className="flex-1 flex items-center justify-center gap-2 bg-dark text-cream text-sm font-semibold
                             py-2.5 rounded-xl hover:bg-mid transition-colors">
                  <Pencil size={14} /> Edit Profile
                </button>
                <button onClick={() => setDeleteTarget(selected)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm
                             font-medium text-red-700 hover:bg-red-50 hover:border-red-200 transition-colors">
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>

            <PetBreedHealthCard pet={selected} onEditBreed={() => openEdit(selected)} />
            <LatestDietCard pet={selected} />
            <PetHealthTips pet={selected} />

            {/* Quick Actions */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { emoji: '📷', label: 'Breed Detection', path: '/detect' },
                { emoji: '🍽️', label: 'Diet Plan', path: `/diet?pet=${selected.id}` },
                { emoji: '❤️', label: 'Health Guide', path: `/health?species=${selected.type}` },
              ].map(({ emoji, label, path }) => (
                <button key={label} onClick={() => navigate(path)} className="qa-card text-center py-4 px-2">
                  <div className="text-2xl mb-2">{emoji}</div>
                  <p className="text-xs font-semibold text-text-main">{label}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <PetFormModal open={formOpen} pet={editingPet} onClose={closeForm} onSaved={handleSaved} />

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.name}?`}
        message={deleteError || 'This permanently removes the pet profile and its photo. This cannot be undone.'}
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />
    </div>
  )
}
