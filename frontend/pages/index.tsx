import Link from 'next/link'
import { motion } from 'framer-motion'

const features = [
  {
    title: 'AI Scenario Simulation',
    description: 'Generate best-case, likely, and worst-case paths before committing your next move.',
  },
  {
    title: 'Predictive Analytics',
    description: 'Quantify outcome probability with data-backed Monte Carlo distribution models.',
  },
  {
    title: 'Risk Detection',
    description: 'Catch downside signals early through confidence bands and risk trend indicators.',
  },
  {
    title: 'Strategic Insights',
    description: 'Turn simulation outputs into practical recommendations and action plans.',
  },
]

export default function HomePage(): JSX.Element {
  return (
    <main className="relative min-h-screen overflow-hidden bg-hero-gradient px-4 py-8 md:px-8">
      <div className="pointer-events-none absolute inset-0 opacity-45 app-grid-overlay" />
      <div className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-sky-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-10 h-80 w-80 rounded-full bg-purple-500/25 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-sky-300">AI Future Simulator</p>
            <h1 className="mt-2 text-2xl font-semibold md:text-3xl">Decision Intelligence Platform</h1>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="btn-secondary">
              Login
            </Link>
            <Link href="/signup" className="btn-primary">
              Get Started
            </Link>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 md:p-7">
            <p className="pill-badge">AI Decision Intelligence</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight md:text-5xl">
              Simulate the Future Before Making Decisions
            </h2>
            <p className="mt-4 text-slate-300 md:text-lg">
              Analyze opportunities, run Monte Carlo simulations, retrieve market intelligence with RAG, and generate
              AI-powered strategic recommendations.
            </p>
            <p className="mt-3 text-sm text-sky-200">Google Maps for decisions: explore paths before you commit.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signup" className="btn-primary">
                Try Simulation
              </Link>
              <Link href="/dashboard" className="btn-secondary">
                View Demo Dashboard
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.08 }}
            className="glass-card p-5"
          >
            <p className="pill-badge">Live Preview</p>
            <h3 className="mt-3 text-lg font-semibold">Demo Dashboard Snapshot</h3>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Model Confidence</p>
                <p className="mt-1 text-2xl font-semibold text-sky-300">82.4%</p>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Success Probability</p>
                <p className="mt-1 text-2xl font-semibold text-emerald-300">67.1%</p>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-3">
                <p className="text-xs text-slate-400">Risk Score</p>
                <p className="mt-1 text-2xl font-semibold text-rose-300">41.3%</p>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {features.map((feature, index) => (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * index }}
              className="glass-card p-4"
            >
              <h4 className="text-base font-semibold">{feature.title}</h4>
              <p className="mt-2 text-sm text-slate-300">{feature.description}</p>
            </motion.article>
          ))}
        </section>
      </div>
    </main>
  )
}
