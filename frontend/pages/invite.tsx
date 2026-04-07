import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useMemo, useState } from 'react'

import {
  acceptWorkspaceInvite,
  fetchWorkspaceInvite,
  WorkspaceInvite,
} from '../lib/api'
import { getToken, setSession } from '../lib/auth'

export default function InvitePage(): JSX.Element {
  const router = useRouter()
  const tokenParam = router.query.token
  const token = useMemo(() => (typeof tokenParam === 'string' ? tokenParam : ''), [tokenParam])

  const [invite, setInvite] = useState<WorkspaceInvite | null>(null)
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!router.isReady) return
    if (!token) {
      setError('Invalid invite link.')
      setLoading(false)
      return
    }

    fetchWorkspaceInvite(token)
      .then((data) => setInvite(data))
      .catch((err) => setError(err?.response?.data?.detail || 'Invite is invalid or expired.'))
      .finally(() => setLoading(false))
  }, [router.isReady, token])

  const handleAccept = async (): Promise<void> => {
    if (!token) return
    setAccepting(true)
    setError('')

    try {
      const auth = await acceptWorkspaceInvite(token)
      setSession(auth.access_token, auth.user)
      router.push('/workspace')
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Unable to accept invite.')
    } finally {
      setAccepting(false)
    }
  }

  const isAuthenticated = Boolean(getToken())
  const loginRedirect = token ? `/login?next=${encodeURIComponent(`/invite?token=${token}`)}` : '/login'
  const signupRedirect = token ? `/signup?next=${encodeURIComponent(`/invite?token=${token}`)}` : '/signup'

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-slate-300">Loading invite...</main>
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-hero-gradient p-4 text-slate-100 md:p-8">
      <div className="pointer-events-none absolute inset-0 opacity-40 app-grid-overlay" />
      <div className="pointer-events-none absolute -top-24 left-0 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-violet-500/25 blur-3xl" />

      <section className="relative mx-auto mt-10 max-w-xl glass-card p-6 md:p-8">
        <p className="pill-badge">AI Future Simulator</p>
        <h1 className="mt-3 text-3xl font-semibold">Workspace Invitation</h1>

        {error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-900/20 p-3 text-sm text-rose-300">{error}</p>
        ) : null}

        {invite ? (
          <div className="mt-5 space-y-3 text-sm text-slate-300">
            <p>
              You were invited as <span className="font-semibold uppercase text-slate-100">{invite.role}</span> with
              <span className="font-semibold text-slate-100"> {invite.email}</span>.
            </p>
            <p className="text-slate-400">Invite expires: {new Date(invite.expires_at).toLocaleString()}</p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          {isAuthenticated ? (
            <button type="button" onClick={handleAccept} disabled={accepting || !invite} className="btn-primary">
              {accepting ? 'Joining workspace...' : 'Accept Invite'}
            </button>
          ) : (
            <>
              <Link href={loginRedirect} className="btn-primary">
                Login to Accept
              </Link>
              <Link href={signupRedirect} className="btn-secondary">
                Create Account
              </Link>
            </>
          )}

          <Link href="/" className="btn-secondary">
            Back to Home
          </Link>
        </div>
      </section>
    </main>
  )
}
