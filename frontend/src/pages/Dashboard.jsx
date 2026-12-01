/**
 * Dashboard: greeting, real stats, quick actions and the user's most recent pets.
 * All numbers come from GET /api/dashboard/summary.
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { dashboardApi } from '../api/pets'
import PetAvatar from '../components/pets/PetAvatar'
import CountUp from '../components/ui/CountUp'
import { ErrorState, Spinner } from '../components/ui/States'
import { formatAge, PET_TYPE_LABEL } from '../utils/pets'
import usePageTitle from '../hooks/usePageTitle'

const quickActions = [
  { icon: '📤', title: 'Upload Pet Image',  sub: 'Detect breed using AI',     path: '/detect' },
  { icon: '➕', title: 'Add Pet Profile',   sub: 'Register a new pet',        path: '/pets'   },
  { icon: '❤️', title: 'View Health Guide', sub: 'Disease info & prevention', path: '/health' },
  { icon: '📍', title: 'Find Vet Nearby',   sub: 'Locate veterinary clinics', path: '/vets'   },
]

export default function Dashboard() {
  usePageTitle('Dashboard')
  const navigate = useNavigate()
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] || 'there'

  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      setData(await dashboardApi.summary())
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => { load() }, [load])

  const stats = [
    { icon: '🐾', label: 'Total Pets', value: data?.stats.totalPets, bg: 'bg-tint-blue' },
    { icon: '🐕', label: 'Dogs',       value: data?.stats.dogs,      bg: 'bg-tint-green' },
    { icon: '🐈', label: 'Cats',       value: data?.stats.cats,      bg: 'bg-tint-orange' },
    { icon: '🔬', label: 'Breed Detections', value: data?.stats.detections, bg: 'bg-tint-purple' },
    { icon: '🍽️', label: 'Pets with Diet Plans', value: data?.stats.dietPlans, bg: 'bg-tint-orange' },
  ]

  return (
    <div className="p-4 sm:p-7">
      {/* Welcome */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-main">Welcome, {firstName} 👋</h1>
        <p className="text-sm text-text-muted mt-0.5">Here's what's happening with your pets today.</p>
      </div>

      {status === 'error' && <div className="mb-7"><ErrorState message={error} onRetry={load} /></div>}

      {/* Stats */}
      {status !== 'error' && (
        <div className="stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-7 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
          {stats.map(({ icon, label, value, bg }) => (
            <div key={label} className="stat-card">
              <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center text-xl mb-3`}>{icon}</div>
              <p className="font-display text-3xl font-bold text-text-main h-9 flex items-center">
                {status === 'loading' ? <Spinner size="sm" /> : <CountUp value={value} />}
              </p>
              <p className="text-xs text-text-muted mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <h2 className="font-display text-lg font-bold text-text-main mb-4">Quick Actions</h2>
      <div className="stagger grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7">
        {quickActions.map(({ icon, title, sub, path }) => (
          <button key={title} onClick={() => navigate(path)} className="qa-card text-left">
            <div className="text-3xl mb-3">{icon}</div>
            <p className="font-semibold text-sm text-text-main mb-1">{title}</p>
            <p className="text-xs text-text-muted">{sub}</p>
          </button>
        ))}
      </div>

      {/* My Pets (full width) */}
      {status === 'ready' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-text-main">
              My Pets
              {data.stats.totalPets > data.recentPets.length && (
                <span className="ml-2 text-xs font-normal text-text-muted">
                  (showing {data.recentPets.length} most recent of {data.stats.totalPets})
                </span>
              )}
            </h3>
            <button onClick={() => navigate('/pets')}
              className="flex items-center gap-1.5 bg-dark text-cream text-xs font-semibold
                         px-3 py-1.5 rounded-lg hover:bg-mid transition-colors">
              {data.recentPets.length ? 'Manage Pets' : <><Plus size={13} /> Add Pet</>}
            </button>
          </div>

          {data.recentPets.length === 0 ? (
            <div className="text-center py-10">
              <div className="text-5xl mb-3">🐾</div>
              <p className="font-semibold text-text-main">You haven't added any pets yet</p>
              <p className="text-sm text-text-muted mt-1">Create a profile for your dog or cat to get started.</p>
              <button onClick={() => navigate('/pets')}
                className="mt-4 inline-flex items-center gap-2 bg-dark text-cream text-sm font-semibold
                           px-5 py-2.5 rounded-xl hover:bg-mid transition-colors">
                <Plus size={15} /> Add your first pet
              </button>
            </div>
          ) : (
            <div className="stagger grid grid-cols-1 md:grid-cols-2 gap-x-6">
              {data.recentPets.map((pet) => (
                <button key={pet.id} onClick={() => navigate(`/pets?id=${pet.id}`)}
                  className="flex items-center gap-3 py-3 border-b border-border text-left
                             hover:bg-cream-light px-2 -mx-2 rounded-lg transition-colors">
                  <PetAvatar pet={pet} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-text-main truncate">{pet.name}</p>
                    <p className="text-xs text-text-muted truncate">
                      {pet.breed || 'Breed not set'} · {formatAge(pet.age)}
                    </p>
                  </div>
                  <span className={`tag text-xs ${pet.type === 'dog' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                    {PET_TYPE_LABEL[pet.type]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
