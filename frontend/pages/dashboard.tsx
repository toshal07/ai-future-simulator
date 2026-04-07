import { motion } from 'framer-motion'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import AppLayout from '../components/AppLayout'
import ChartPanel from '../components/ChartPanel'
import { fetchSimulations, fetchWorkspace, SimulationListItem, WorkspaceResponse } from '../lib/api'
import { getToken, getUser, SessionUser } from '../lib/auth'

export default function DashboardPage(): JSX.Element {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [simulations, setSimulations] = useState<SimulationListItem[]>([])
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.replace('/login')
      return
    }

    const sessionUser = getUser()
    setUser(sessionUser)

    Promise.allSettled([fetchSimulations(), fetchWorkspace()])
      .then((results) => {
        if (results[0].status === 'fulfilled') {
          setSimulations(results[0].value)
        } else {
          setSimulations([])
        }

        if (results[1].status === 'fulfilled') {
          setWorkspace(results[1].value)
        } else {
          setWorkspace(null)
        }
      })
      .finally(() => setLoading(false))
  }, [router])

  const averageSuccess = useMemo(() => {
    if (!simulations.length) return 0
    const total = simulations.reduce((sum, item) => sum + item.success_probability, 0)
    return total / simulations.length
  }, [simulations])

  const trendData = useMemo(
    () =>
      simulations
        .slice(0, 12)
        .reverse()
        .map((item, index) => ({
          run: `Run ${index + 1}`,
          success: item.success_probability,
          risk: item.risk_score,
        })),
    [simulations]
  )

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-slate-300">Loading dashboard...</main>
  }

  return (
    <AppLayout
      title="AI Future Simulator"
      subtitle="Predict possible future outcomes before making decisions"
      user={user}
    >
      <section className="grid gap-4 md:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="kpi-card">
          <p className="kpi-label">Total Simulations</p>
          <p className="mt-2 text-3xl font-semibold text-sky-300">{simulations.length}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="kpi-card"
        >
          <p className="kpi-label">Average Success Probability</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-300">{averageSuccess.toFixed(1)}%</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="kpi-card"
        >
          <p className="kpi-label">Current Workspace Role</p>
          <p className="mt-2 text-3xl font-semibold text-purple-300">
            {workspace?.current_workspace.role || user?.role || 'viewer'}
          </p>
        </motion.div>
      </section>

      <section className="glass-card p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="pill-badge">AI Insights</p>
            <h3 className="mt-2 text-lg font-semibold">Run a new decision simulation</h3>
            <p className="text-sm text-slate-400">Model different outcomes before committing resources.</p>
          </div>
          <button type="button" onClick={() => router.push('/new-simulation')} className="btn-primary">
            New Simulation
          </button>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <ChartPanel title="Success Probability Trend" subtitle="Recent simulation runs">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="run" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip />
              <Line type="monotone" dataKey="success" stroke="#38bdf8" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Risk Curve" subtitle="Risk movement by run">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="run" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip />
              <Area type="monotone" dataKey="risk" stroke="#fb7185" fill="url(#riskFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass-card p-4">
          <h3 className="text-lg font-semibold">Workspace Snapshot</h3>
          <p className="mt-2 text-sm text-slate-300">
            {workspace?.current_workspace.name || user?.team_name || 'Workspace'} • Role:{' '}
            {workspace?.current_workspace.role || user?.role || 'viewer'}
          </p>
          <div className="mt-3 space-y-2">
            {workspace?.members.slice(0, 5).map((member) => (
              <div key={member.id} className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2">
                <p className="font-medium">{member.name}</p>
                <p className="text-xs text-slate-400">
                  {member.email} • {member.role}
                </p>
              </div>
            ))}
            {!workspace?.members.length ? <p className="text-slate-400">No members available.</p> : null}
          </div>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-lg font-semibold">Simulation History Preview</h3>
          <div className="mt-3 space-y-2">
            {simulations.slice(0, 5).map((item) => (
              <motion.button
                key={item.id}
                whileHover={{ y: -1, scale: 1.005 }}
                type="button"
                onClick={() => router.push(`/results?id=${item.id}`)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/70 p-3 text-left"
              >
                <p className="text-sm font-medium">{item.decision_type}</p>
                <p className="text-xs text-slate-400">
                  By {item.created_by} • Success {item.success_probability.toFixed(1)}% • Risk {item.risk_score.toFixed(1)}%
                </p>
              </motion.button>
            ))}
            {!simulations.length ? <p className="text-sm text-slate-400">No simulations yet.</p> : null}
          </div>
        </div>
      </section>
    </AppLayout>
  )
}
