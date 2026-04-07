import { motion } from 'framer-motion'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import AppLayout from '../components/AppLayout'
import ChartPanel from '../components/ChartPanel'
import RiskIndicator from '../components/RiskIndicator'
import ScenarioCard from '../components/ScenarioCard'
import { downloadReport, fetchSimulationById, SimulationDetail } from '../lib/api'
import { getToken, getUser, SessionUser } from '../lib/auth'

export default function ResultsPage(): JSX.Element {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [result, setResult] = useState<SimulationDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.replace('/login')
      return
    }

    const simulationId = router.query.id
    setUser(getUser())

    if (!simulationId || typeof simulationId !== 'string') {
      setLoading(false)
      return
    }

    fetchSimulationById(simulationId)
      .then((data) => setResult(data))
      .catch(() => setError('Unable to load this simulation result.'))
      .finally(() => setLoading(false))
  }, [router, router.query.id])

  const distributionChartData = useMemo(() => {
    if (!result) return []

    const bins = result.simulation.distribution.bins
    const counts = result.simulation.distribution.counts

    return counts.map((count, index) => ({
      bucket: `${bins[index].toFixed(2)} to ${bins[index + 1]?.toFixed(2) || bins[index].toFixed(2)}`,
      count,
    }))
  }, [result])

  const handleDownloadReport = async (): Promise<void> => {
    if (!result) return
    await downloadReport(result.id)
  }

  return (
    <AppLayout
      title="Simulation Results"
      subtitle="Probability modeling, risk scoring, and future scenario narratives"
      user={user}
    >
      {loading ? <p className="text-slate-400">Loading results...</p> : null}
      {error ? (
        <p className="rounded-xl border border-rose-500/40 bg-rose-900/20 p-3 text-sm text-rose-300">{error}</p>
      ) : null}

      {result ? (
        <>
          <section className="glass-card p-4 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="pill-badge">Decision Overview</p>
                <h3 className="mt-2 text-xl font-semibold">{result.decision_type}</h3>
                <p className="text-sm text-slate-400">
                  {result.location} • {result.time_horizon} month horizon • By {result.created_by}
                </p>
              </div>
              <button type="button" onClick={handleDownloadReport} className="btn-primary">
                Download Strategy Report (PDF)
              </button>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            <div className="kpi-card">
              <p className="kpi-label">Success Probability</p>
              <p className="mt-2 text-3xl font-semibold text-emerald-300">{result.simulation.success_probability}%</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">Failure Probability</p>
              <p className="mt-2 text-3xl font-semibold text-rose-300">{result.simulation.failure_probability}%</p>
            </div>
            <div className="kpi-card">
              <p className="kpi-label">Confidence Level</p>
              <p className="mt-2 text-3xl font-semibold text-sky-300">{result.simulation.confidence_level}%</p>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <RiskIndicator label="Risk Score" value={result.simulation.risk_score} />
            <RiskIndicator label="Opportunity Score" value={result.analysis.opportunity_score} />
          </section>

          <ChartPanel title="Probability Distribution Chart" subtitle="Monte Carlo output distribution">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distributionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="bucket" hide />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>

          <section className="grid gap-4 md:grid-cols-3">
            <ScenarioCard title="Best Case Scenario" text={result.scenarios.best_case} variant="best" />
            <ScenarioCard title="Most Likely Outcome" text={result.scenarios.most_likely} variant="likely" />
            <ScenarioCard title="Worst Case Scenario" text={result.scenarios.worst_case} variant="worst" />
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4">
              <h3 className="text-lg font-semibold">AI Generated Insights</h3>
              <p className="mt-2 text-sm text-slate-300">{result.insights.summary}</p>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-300">
                {result.insights.key_insights.map((insight) => (
                  <li key={insight}>{insight}</li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="glass-card p-4"
            >
              <h3 className="text-lg font-semibold">n8n Alert Status</h3>
              <p className="mt-2 text-sm text-slate-300">
                {result.insights.n8n_alert?.reason || 'No alert metadata was attached.'}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                Attempted: {String(result.insights.n8n_alert?.attempted ?? false)} • Sent:{' '}
                {String(result.insights.n8n_alert?.sent ?? false)}
              </p>
            </motion.div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="glass-card p-4">
              <h3 className="text-lg font-semibold">RAG Knowledge Context</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-300">
                {result.rag_context.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="glass-card p-4">
              <h3 className="text-lg font-semibold">Simulation Metadata</h3>
              <p className="mt-2 text-sm text-slate-300">Workspace ID: {result.team_id}</p>
              <p className="mt-1 text-sm text-slate-300">Created by: {result.created_by}</p>
              <p className="mt-1 text-sm text-slate-300">Simulation ID: {result.id}</p>
            </div>
          </section>
        </>
      ) : null}
    </AppLayout>
  )
}
