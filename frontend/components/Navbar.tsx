import { SessionUser } from '../lib/auth'

type NavbarProps = {
  title: string
  subtitle: string
  user: SessionUser | null
}

export default function Navbar({ title, subtitle, user }: NavbarProps): JSX.Element {
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  return (
    <header className="glass-card mb-2 p-4 md:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="pill-badge">{today}</p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-100 md:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-slate-400 md:text-base">{subtitle}</p>
        </div>

        <div className="rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
          <p>
            Signed in as <span className="font-semibold text-sky-300">{user?.name || 'User'}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {user?.team_name || 'Workspace'} • {user?.role || 'viewer'}
          </p>
        </div>
      </div>
    </header>
  )
}
