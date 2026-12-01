/**
 * Diet Plan page: choose a pet → enter/confirm details → generate a plan.
 * Plans are saved per pet (last 5 kept); `/diet?pet=<id>` opens a pet directly.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { History, Trash2, Plus } from 'lucide-react'
import { petsApi } from '../api/pets'
import { dietPlansApi } from '../api/dietPlans'
import PetAvatar from '../components/pets/PetAvatar'
import DietPlanForm from '../components/diet/DietPlanForm'
import DietPlanView from '../components/diet/DietPlanView'
import HealthDisclaimer from '../components/health/HealthDisclaimer'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { LoadingState, ErrorState, EmptyState, Spinner } from '../components/ui/States'
import usePageTitle from '../hooks/usePageTitle'

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function DietPlan() {
  usePageTitle('Diet Plan')
  const [params, setParams] = useSearchParams()
  const [pets, setPets] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  const [plan, setPlan] = useState(null)
  const [planStatus, setPlanStatus] = useState('idle') // idle | loading | ready | error
  const [history, setHistory] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const planRef = useRef(null)

  const loadPets = useCallback(async () => {
    setStatus('loading')
    try {
      const { pets } = await petsApi.list()
      setPets(pets)
      setStatus('ready')
    } catch (err) {
      setError(err.message)
      setStatus('error')
    }
  }, [])
  useEffect(() => { loadPets() }, [loadPets])

  const selected = pets.find((p) => p.id === params.get('pet')) || pets[0] || null

  // Load the latest plan and history when the selected pet changes
  const loadPlans = useCallback(async (petId) => {
    setPlanStatus('loading')
    setServerError('')
    setFieldErrors({})
    try {
      const [{ plan }, { plans }] = await Promise.all([dietPlansApi.latest(petId), dietPlansApi.list(petId)])
      setPlan(plan)
      setHistory(plans)
      setPlanStatus('ready')
    } catch {
      setPlan(null)
      setHistory([])
      setPlanStatus('error')
    }
  }, [])
  useEffect(() => { if (selected) loadPlans(selected.id) }, [selected?.id, loadPlans]) // eslint-disable-line react-hooks/exhaustive-deps

  const selectPet = (id) => setParams({ pet: id }, { replace: true })

  const generate = async (data) => {
    setSubmitting(true)
    setServerError('')
    setFieldErrors({})
    try {
      const { plan: created, pet } = await dietPlansApi.create(data)
      setPlan(created)
      setPets((list) => list.map((p) => (p.id === pet.id ? pet : p)))
      const { plans } = await dietPlansApi.list(pet.id)
      setHistory(plans)
      setTimeout(() => planRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    } catch (err) {
      setServerError(err.message)
      setFieldErrors(err.fieldErrors || {})
    } finally {
      setSubmitting(false)
    }
  }

  const openPlan = async (id) => {
    setPlanStatus('loading')
    try {
      const { plan } = await dietPlansApi.get(id)
      setPlan(plan)
      setPlanStatus('ready')
      planRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch {
      setPlanStatus('error')
    }
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await dietPlansApi.remove(deleteTarget.id)
      setDeleteTarget(null)
      await loadPlans(selected.id)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-4 sm:p-7">
      <div className="mb-5 no-print">
        <h1 className="font-display text-2xl font-bold text-text-main">Diet Plan</h1>
        <p className="text-sm text-text-muted mt-0.5">A daily feeding plan based on type, breed, age, weight, neuter status and activity.</p>
      </div>

      {/* Disclaimer (SRS FR-5.2): shown on screen and printed at the top of the plan */}
      <div className="mb-5"><HealthDisclaimer compact /></div>

      {status === 'loading' && <LoadingState label="Loading your pets…" />}
      {status === 'error' && <ErrorState message={error} onRetry={loadPets} />}
      {status === 'ready' && pets.length === 0 && (
        <EmptyState title="Add a pet first" description="Diet plans are created for a pet in your profile."
          action={<Link to="/pets" className="inline-flex items-center gap-2 bg-dark text-cream text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-mid"><Plus size={15} /> Add a pet</Link>} />
      )}

      {status === 'ready' && selected && (
        <>
          {/* Pet selector */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-1 px-1 no-print">
            {pets.map((p) => (
              <button key={p.id} onClick={() => selectPet(p.id)}
                className={`flex items-center gap-2 shrink-0 pl-1.5 pr-3 py-1.5 rounded-xl border text-sm font-semibold transition-colors
                            ${selected.id === p.id ? 'bg-dark text-cream border-dark' : 'bg-parchment border-border text-text-soft hover:border-sage'}`}>
                <PetAvatar pet={p} size="sm" /> {p.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] gap-5 items-start">
            <div className="space-y-4 no-print">
              <DietPlanForm pet={selected} onSubmit={generate} submitting={submitting}
                serverError={serverError} serverFieldErrors={fieldErrors} />

              {history.length > 0 && (
                <div className="card">
                  <h3 className="font-display text-sm font-bold text-text-main mb-2 flex items-center gap-2"><History size={15} /> Saved plans</h3>
                  <ul className="space-y-1">
                    {history.map((h) => (
                      <li key={h.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${plan?.id === h.id ? 'bg-cream-light' : ''}`}>
                        <button onClick={() => openPlan(h.id)} className="flex-1 text-left text-xs">
                          <span className="font-semibold text-text-main">{h.kcalPerDay} kcal/day</span>
                          <span className="text-text-muted"> · {h.weightKg} kg · {formatDate(h.createdAt)}</span>
                        </button>
                        <button onClick={() => setDeleteTarget(h)} aria-label="Delete plan" className="p-1 text-text-muted hover:text-red-600"><Trash2 size={13} /></button>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-text-muted mt-2">The last 5 plans are kept per pet.</p>
                </div>
              )}
            </div>

            <div ref={planRef} className="min-w-0 scroll-mt-20">
              {planStatus === 'loading' && <div className="card flex justify-center py-16"><Spinner /></div>}
              {planStatus === 'error' && <ErrorState message="Could not load the diet plan." onRetry={() => loadPlans(selected.id)} />}
              {planStatus === 'ready' && !plan && (
                <EmptyState emoji="🍽️" title={`No diet plan for ${selected.name} yet`}
                  description="Check the details on the left and click “Generate diet plan”." />
              )}
              {planStatus === 'ready' && plan && <DietPlanView plan={plan} />}
            </div>
          </div>
        </>
      )}

      <ConfirmDialog open={!!deleteTarget} title="Delete this diet plan?" message="The saved plan will be removed. You can always generate a new one."
        confirmLabel={deleting ? 'Deleting…' : 'Delete'} danger loading={deleting} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
