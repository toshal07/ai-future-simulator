import { motion } from 'framer-motion'

type RiskIndicatorProps = {
  label: string
  value: number
}

export default function RiskIndicator({ label, value }: RiskIndicatorProps): JSX.Element {
  const normalized = Math.max(0, Math.min(100, value))
  const tone = normalized < 35 ? 'Low' : normalized < 70 ? 'Medium' : 'High'
  const color =
    normalized < 35
      ? 'from-emerald-400 to-cyan-400'
      : normalized < 70
        ? 'from-amber-400 to-orange-400'
        : 'from-rose-400 to-red-500'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="glass-card p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm text-slate-300">{label}</h4>
        <div className="text-right">
          <span className="text-xl font-semibold">{normalized.toFixed(1)}%</span>
          <p className="text-[11px] uppercase tracking-wide text-slate-400">{tone}</p>
        </div>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-800">
        <div className={`h-full rounded-full bg-gradient-to-r ${color}`} style={{ width: `${normalized}%` }} />
      </div>
    </motion.div>
  )
}
