import { motion } from 'framer-motion'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useState } from 'react'

import AppLayout from '../components/AppLayout'
import { fetchSimulations, SimulationListItem } from '../lib/api'
import { getToken, getUser, SessionUser } from '../lib/auth'

export default function HistoryPage(): JSX.Element {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [items, setItems] = useState<SimulationListItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.replace('/login')
      return
    }

    setUser(getUser())
    fetchSimulations()
      .then((data) => setItems(data))
      .finally(() => setLoading(false))
  }, [router])

  const averageRisk = useMemo(() => {
    if (!items.length) return 0
    return items.reduce((sum, item) => sum + item.risk_score, 0) / items.length
  }, [items])

  return (
    <AppLayout title="Simulation History" subtitle="Revisit and compare past outcomes" user={user}>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="kpi-card">
          <p className="kpi-label">Stored Simulations</p>
          <p className="mt-2 text-3xl font-semibold text-sky-300">{items.length}</p>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Average Risk Score</p>
          <p className="mt-2 text-3xl font-semibold text-rose-300">{averageRisk.toFixed(1)}%</p>
        </div>
      </section>

      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-300">
              <tr>
                <th className="px-4 py-3">Decision</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Success</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-slate-800 hover:bg-slate-900/40">
                  <td className="px-4 py-3">{item.decision_type}</td>
                  <td className="px-4 py-3 text-slate-300">{item.location}</td>
                  <td className="px-4 py-3 text-emerald-300">{item.success_probability.toFixed(1)}%</td>
                  <td className="px-4 py-3 text-rose-300">{item.risk_score.toFixed(1)}%</td>
                  <td className="px-4 py-3 text-slate-400">{new Date(item.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => router.push(`/results?id=${item.id}`)}
                      className="btn-secondary px-3 py-1 text-sm"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
      {!items.length && !loading ? <p className="text-sm text-slate-400">No simulation history available yet.</p> : null}
    </AppLayout>
  )
}
