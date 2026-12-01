/**
 * "Diet plan" card on the Pet Profile: latest plan summary, or a prompt to create one.
 * Shows "may be out of date" when the pet's weight or life stage changed since.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UtensilsCrossed, RefreshCw, AlertTriangle } from 'lucide-react'
import { dietPlansApi } from '../../api/dietPlans'
import { Spinner } from '../ui/States'
import { DISCLAIMER_TEXT } from '../health/HealthDisclaimer'

export default function LatestDietCard({ pet }) {
  const [state, setState] = useState({ status: 'loading', plan: null, outdated: [] })

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading', plan: null, outdated: [] })
    dietPlansApi.latest(pet.id)
      .then(({ plan, outdated }) => { if (!cancelled) setState({ status: 'ready', plan, outdated }) })
      .catch(() => { if (!cancelled) setState({ status: 'error', plan: null, outdated: [] }) })
    return () => { cancelled = true }
  }, [pet.id, pet.weightKg, pet.age?.totalMonths])

  if (state.status === 'error') return null
  const { plan, outdated } = state

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-base font-bold text-text-main flex items-center gap-2">
          <UtensilsCrossed size={17} className="text-mid" /> Diet plan
        </h3>
        {plan && (
          <Link to={`/diet?pet=${pet.id}`} className="text-xs font-semibold text-mid hover:text-dark shrink-0">View plan →</Link>
        )}
      </div>

      {state.status === 'loading' && <div className="flex justify-center py-3"><Spinner size="sm" /></div>}

      {state.status === 'ready' && !plan && (
        <div className="text-sm text-text-soft">
          No diet plan yet.{' '}
          <Link to={`/diet?pet=${pet.id}`} className="font-semibold text-mid hover:text-dark">Create one →</Link>
        </div>
      )}

      {state.status === 'ready' && plan && (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-cream-light rounded-xl p-2.5"><p className="text-[10px] text-text-muted">Daily energy</p><p className="text-sm font-bold text-text-main">{plan.result.kcalPerDay} kcal</p></div>
            <div className="bg-cream-light rounded-xl p-2.5"><p className="text-[10px] text-text-muted">Meals</p><p className="text-sm font-bold text-text-main">{plan.result.meals.text.split(' ')[0]}</p></div>
            <div className="bg-cream-light rounded-xl p-2.5"><p className="text-[10px] text-text-muted">{plan.result.portion ? 'Food / day' : 'Plan'}</p><p className="text-sm font-bold text-text-main">{plan.result.portion ? `${plan.result.portion.gramsPerDay} g` : 'Home-cooked'}</p></div>
          </div>
          <p className="text-[11px] text-text-muted mt-2">Created {new Date(plan.createdAt).toLocaleDateString()} for {plan.inputs.weightKg} kg ({plan.result.lifeStage.label.toLowerCase()}).</p>
          {outdated.length > 0 && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span className="flex-1">Plan may be out of date: {outdated.join('; ')}.</span>
              <Link to={`/diet?pet=${pet.id}`} className="font-semibold inline-flex items-center gap-1 shrink-0"><RefreshCw size={12} /> Regenerate</Link>
            </div>
          )}
        </>
      )}
      <p className="text-[11px] text-text-muted mt-3">{DISCLAIMER_TEXT}</p>
    </div>
  )
}
