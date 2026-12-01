/**
 * Admin overview = "System Reports" (report DFD Level 0/1, Figs 4.16 and 4.17):
 * totals across the system and activity in the last 30 days.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import { LoadingState, ErrorState } from '../../components/ui/States'
import usePageTitle from '../../hooks/usePageTitle'

function Stat({ label, value, sub, to }) {
  const body = (
    <>
      <p className="font-display text-2xl font-bold text-text-main">{value}</p>
      <p className="text-xs text-text-muted mt-0.5">{label}</p>
      {sub && <p className="text-[11px] text-text-muted mt-1">{sub}</p>}
    </>
  )
  return to ? <Link to={to} className="qa-card !p-4 block">{body}</Link> : <div className="card !p-4">{body}</div>
}

export default function AdminOverview() {
  usePageTitle('Admin Panel')
  const [state, setState] = useState({ status: 'loading' })

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      setState({ status: 'ready', data: await adminApi.overview() })
    } catch (err) {
      setState({ status: 'error', message: err.message })
    }
  }, [])
  useEffect(() => { load() }, [load])

  if (state.status === 'loading') return <LoadingState label="Loading system reports…" />
  if (state.status === 'error') return <ErrorState message={state.message} onRetry={load} />
  const { totals, last30Days, dietRulesVersion } = state.data

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-display text-base font-bold text-text-main mb-3">System totals</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <Stat label="Users" value={totals.users} sub={`${totals.admins} admin${totals.admins === 1 ? '' : 's'}`} to="/admin/users" />
          <Stat label="Pets" value={totals.pets} sub={`${totals.dogs} dogs · ${totals.cats} cats`} />
          <Stat label="AI breed detections" value={totals.detections} />
          <Stat label="Diet plans" value={totals.dietPlans} sub={`Diet rules version ${dietRulesVersion}`} to="/admin/diet-rules" />
          <Stat label="Breed profiles" value={totals.breeds} to="/admin/breeds" />
          <Stat label="Health topics" value={totals.healthTopics} to="/admin/health" />
        </div>
      </section>
      <section>
        <h2 className="font-display text-base font-bold text-text-main mb-3">Last 30 days</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="New users" value={last30Days.users} />
          <Stat label="New pets" value={last30Days.pets} />
          <Stat label="AI breed detections" value={last30Days.detections} />
          <Stat label="Diet plans created" value={last30Days.dietPlans} />
        </div>
      </section>
    </div>
  )
}
