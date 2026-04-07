import { FormEvent, useState } from 'react'

import { SimulationPayload } from '../lib/api'

type SimulationFormProps = {
  onSubmit: (payload: SimulationPayload) => Promise<void>
  loading: boolean
}

export default function SimulationForm({ onSubmit, loading }: SimulationFormProps): JSX.Element {
  const [decisionType, setDecisionType] = useState('Startup Launch')
  const [investmentAmount, setInvestmentAmount] = useState(500000)
  const [location, setLocation] = useState('India')
  const [timeHorizon, setTimeHorizon] = useState(24)
  const [decisionDescription, setDecisionDescription] = useState(
    'Launch an AI-driven B2B SaaS product for financial forecasting in mid-market companies.'
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    await onSubmit({
      decision_type: decisionType,
      investment_amount: investmentAmount,
      location,
      time_horizon: timeHorizon,
      decision_description: decisionDescription,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card glow-border grid gap-4 p-5 md:grid-cols-2">
      <div>
        <label htmlFor="decisionType" className="mb-1 block text-sm text-slate-300">
          Decision Type
        </label>
        <select
          id="decisionType"
          value={decisionType}
          onChange={(event) => setDecisionType(event.target.value)}
          className="field-input"
        >
          <option>Startup Launch</option>
          <option>Career Move</option>
          <option>Investment Decision</option>
          <option>Product Launch</option>
        </select>
      </div>

      <div>
        <label htmlFor="investmentAmount" className="mb-1 block text-sm text-slate-300">
          Investment Amount (USD)
        </label>
        <input
          id="investmentAmount"
          type="number"
          min={0}
          value={investmentAmount}
          onChange={(event) => setInvestmentAmount(Number(event.target.value))}
          className="field-input"
        />
      </div>

      <div>
        <label htmlFor="location" className="mb-1 block text-sm text-slate-300">
          Location
        </label>
        <input
          id="location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          className="field-input"
        />
      </div>

      <div>
        <label htmlFor="timeHorizon" className="mb-1 block text-sm text-slate-300">
          Time Horizon: {timeHorizon} months
        </label>
        <input
          id="timeHorizon"
          type="range"
          min={1}
          max={60}
          value={timeHorizon}
          onChange={(event) => setTimeHorizon(Number(event.target.value))}
          className="w-full accent-sky-400"
        />
        <div className="mt-1 flex justify-between text-[11px] text-slate-500">
          <span>1m</span>
          <span>12m</span>
          <span>24m</span>
          <span>60m</span>
        </div>
      </div>

      <div className="md:col-span-2">
        <label htmlFor="decisionDescription" className="mb-1 block text-sm text-slate-300">
          Decision Summary
        </label>
        <textarea
          id="decisionDescription"
          rows={5}
          value={decisionDescription}
          onChange={(event) => setDecisionDescription(event.target.value)}
          className="field-input"
        />
      </div>

      <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 text-xs text-slate-400">
        <p>AI engine uses RAG signals + Monte Carlo simulation to estimate outcome confidence.</p>
        <button type="submit" disabled={loading} className="btn-primary min-w-[220px]">
          {loading ? 'Running Simulation...' : 'Simulate Future Outcomes'}
        </button>
      </div>
    </form>
  )
}
