import Link from 'next/link'
import { useRouter } from 'next/router'
import { FormEvent, useMemo, useState } from 'react'

import { login } from '../lib/api'
import { setSession } from '../lib/auth'

export default function LoginPage(): JSX.Element {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const nextRoute = useMemo(() => {
    const raw = router.query.next
    if (typeof raw === 'string' && raw.startsWith('/')) {
      return raw
    }
    return '/dashboard'
  }, [router.query.next])

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const result = await login(email, password)
      setSession(result.access_token, result.user)
      router.push(nextRoute)
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Login failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const signupHref = nextRoute !== '/dashboard' ? `/signup?next=${encodeURIComponent(nextRoute)}` : '/signup'

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-hero-gradient px-4">
      <div className="pointer-events-none absolute inset-0 opacity-40 app-grid-overlay" />
      <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-sky-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-purple-500/25 blur-3xl" />

      <form onSubmit={onSubmit} className="glass-card relative z-10 w-full max-w-md space-y-4 p-6">
        <p className="pill-badge">Welcome Back</p>
        <h1 className="text-2xl font-semibold">Login</h1>
        <p className="text-sm text-slate-400">Access your AI Future Simulator workspace.</p>

        <div>
          <label htmlFor="email" className="mb-1 block text-sm text-slate-300">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field-input"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm text-slate-300">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="field-input"
          />
        </div>

        {error ? <p className="text-sm text-rose-300">{error}</p> : null}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Signing in...' : 'Login'}
        </button>

        <p className="text-sm text-slate-400">
          New here?{' '}
          <Link href={signupHref} className="text-sky-300">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  )
}
