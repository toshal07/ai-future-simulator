import { motion } from 'framer-motion'
import { ReactNode } from 'react'

type ChartPanelProps = {
  title: string
  subtitle?: string
  children: ReactNode
}

export default function ChartPanel({ title, subtitle, children }: ChartPanelProps): JSX.Element {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="glass-card glow-border p-4"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="pill-badge">Data Panel</p>
          <h3 className="mt-2 text-lg font-semibold">{title}</h3>
          {subtitle ? <p className="text-sm text-slate-400">{subtitle}</p> : null}
        </div>
      </div>
      <div className="h-72 w-full">{children}</div>
    </motion.section>
  )
}
