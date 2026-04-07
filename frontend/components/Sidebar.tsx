import Link from 'next/link'
import { useRouter } from 'next/router'

import { clearSession, SessionUser } from '../lib/auth'

const items = [
  { label: 'Dashboard', href: '/dashboard', short: 'DB' },
  { label: 'New Simulation', href: '/new-simulation', short: 'NS' },
  { label: 'History', href: '/history', short: 'HI' },
  { label: 'Reports', href: '/results', short: 'RP' },
  { label: 'Workspace', href: '/workspace', short: 'WS' },
]

type SidebarProps = {
  user: SessionUser | null
}

export default function Sidebar({ user }: SidebarProps): JSX.Element {
  const router = useRouter()

  const onLogout = (): void => {
    clearSession()
    router.push('/login')
  }

  return (
    <aside className="relative z-10 flex w-full flex-col border-b border-slate-700/50 bg-slate-950/70 p-4 lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r lg:p-5">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-sky-300">AI Intelligence</p>
        <h1 className="mt-2 text-2xl font-semibold">AI Future Simulator</h1>
        <p className="mt-1 text-sm text-slate-400">Google Maps for decisions</p>
      </div>

      <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900/70 p-3 text-xs text-slate-300">
        <p className="font-medium text-sky-300">{user?.team_name || 'Workspace'}</p>
        <p className="mt-1 uppercase tracking-wide">Role: {user?.role || 'viewer'}</p>
      </div>

      <nav className="mt-5 grid gap-2">
        {items.map((item) => {
          const active = router.pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? 'group flex items-center gap-3 rounded-xl border border-sky-400/50 bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-3 py-2.5 text-slate-100 shadow-glow'
                  : 'group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-slate-300 hover:border-slate-600 hover:bg-slate-900/70 hover:text-slate-100'
              }
            >
              <span
                className={
                  active
                    ? 'inline-flex h-7 w-7 items-center justify-center rounded-lg border border-sky-300/50 bg-sky-400/10 text-[10px] font-semibold text-sky-200'
                    : 'inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-[10px] font-semibold text-slate-400 group-hover:text-slate-200'
                }
              >
                {item.short}
              </span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <button type="button" onClick={onLogout} className="btn-secondary mt-6 w-full">
        Logout
      </button>
    </aside>
  )
}
