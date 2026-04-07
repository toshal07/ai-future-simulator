import { ReactNode } from 'react'

import { SessionUser } from '../lib/auth'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

type AppLayoutProps = {
  title: string
  subtitle: string
  user: SessionUser | null
  children: ReactNode
}

export default function AppLayout({ title, subtitle, user, children }: AppLayoutProps): JSX.Element {
  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[18rem_1fr]">
      <div className="pointer-events-none absolute inset-0 opacity-40 app-grid-overlay" />
      <div className="pointer-events-none absolute -left-20 top-16 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-1/4 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />

      <Sidebar user={user} />

      <main className="relative z-10 w-full p-4 md:p-6">
        <div className="mx-auto w-full max-w-[1280px] space-y-5">
          <Navbar title={title} subtitle={subtitle} user={user} />
          <div className="space-y-5">{children}</div>
        </div>
      </main>
    </div>
  )
}
