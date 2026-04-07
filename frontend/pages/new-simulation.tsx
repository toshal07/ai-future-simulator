import { motion } from 'framer-motion'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'

import AppLayout from '../components/AppLayout'
import SimulationForm from '../components/SimulationForm'
import { simulateDecision, SimulationPayload } from '../lib/api'
import { getToken, getUser, SessionUser } from '../lib/auth'

const guidance = [
  'Use clear decision goals and expected constraints.',
  'Set a realistic time horizon for better confidence estimates.',
  'Include market assumptions in the summary for stronger scenario quality.',
]

export default function NewSimulationPage(): JSX.Element {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.replace('/login')
      return
    }
    setUser(getUser())
  }, [router])

  const handleSimulation = async (payload: SimulationPayload): Promise<void> => {
    setLoading(true)
    setError('')

    try {
      const result = await simulateDecision(payload)
      router.push(`/results?id=${result.id}`)
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Simulation failed. Please retry.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout
      title="New Simulation"
      subtitle="Enter your decision details and simulate future outcomes"
      user={user}
    >
      {error ? (
        <p className="rounded-xl border border-rose-500/40 bg-rose-900/20 p-3 text-sm text-rose-300">{error}</p>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <SimulationForm onSubmit={handleSimulation} loading={loading} />

        <motion.aside
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card p-4"
        >
          <p className="pill-badge">AI Assistant</p>
          <h3 className="mt-2 text-lg font-semibold">Prompt Quality Tips</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {guidance.map((tip) => (
              <li key={tip} className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2">
                {tip}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-slate-500">
            Richer context produces stronger scenario narratives and cleaner risk signals.
          </p>
        </motion.aside>
      </section>
    </AppLayout>
  )
}
