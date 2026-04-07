import { motion } from 'framer-motion'

type ScenarioVariant = 'best' | 'likely' | 'worst'

type ScenarioCardProps = {
  title: string
  text: string
  variant: ScenarioVariant
}

const variantClass: Record<ScenarioVariant, string> = {
  best: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-200',
  likely: 'border-sky-400/50 bg-sky-500/10 text-sky-200',
  worst: 'border-rose-400/50 bg-rose-500/10 text-rose-200',
}

export default function ScenarioCard({ title, text, variant }: ScenarioCardProps): JSX.Element {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className={`glass-card p-4 ${variantClass[variant]}`}
    >
      <p className="pill-badge">Scenario</p>
      <h4 className="mt-2 text-base font-semibold text-slate-100">{title}</h4>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{text}</p>
    </motion.article>
  )
}
