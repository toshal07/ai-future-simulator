import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/router'

import AppLayout from '../components/AppLayout'
import {
  createWorkspace,
  fetchWorkspace,
  inviteWorkspaceMember,
  removeWorkspaceMember,
  switchWorkspace,
  updateWorkspaceMemberRole,
  WorkspaceInvite,
  WorkspaceResponse,
} from '../lib/api'
import { getToken, getUser, SessionUser, setSession } from '../lib/auth'

const roleOptions: Array<'admin' | 'analyst' | 'viewer'> = ['admin', 'analyst', 'viewer']

function normalizeRole(role: string): 'admin' | 'analyst' | 'viewer' {
  if (role === 'admin' || role === 'analyst' || role === 'viewer') return role
  return 'viewer'
}

export default function WorkspacePage(): JSX.Element {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createName, setCreateName] = useState('')
  const [creatingWorkspace, setCreatingWorkspace] = useState(false)

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'admin' | 'analyst' | 'viewer'>('analyst')
  const [inviting, setInviting] = useState(false)
  const [lastInvite, setLastInvite] = useState<WorkspaceInvite | null>(null)

  const [roleDrafts, setRoleDrafts] = useState<Record<number, 'admin' | 'analyst' | 'viewer'>>({})
  const [updatingMemberId, setUpdatingMemberId] = useState<number | null>(null)
  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null)

  const canManageMembers = useMemo(
    () => user?.role === 'owner' || user?.role === 'admin',
    [user?.role],
  )

  const loadWorkspace = async (): Promise<void> => {
    const data = await fetchWorkspace()
    const drafts: Record<number, 'admin' | 'analyst' | 'viewer'> = {}
    data.members.forEach((member) => {
      if (member.role !== 'owner') {
        drafts[member.id] = normalizeRole(member.role)
      }
    })

    setWorkspace(data)
    setRoleDrafts(drafts)
  }

  useEffect(() => {
    const token = getToken()
    if (!token) {
      router.replace('/login')
      return
    }

    const sessionUser = getUser()
    setUser(sessionUser)

    loadWorkspace()
      .catch(() => setError('Unable to load workspace data.'))
      .finally(() => setLoading(false))
  }, [router])

  const handleSwitchWorkspace = async (teamId: number): Promise<void> => {
    setError('')
    try {
      const auth = await switchWorkspace(teamId)
      setSession(auth.access_token, auth.user)
      setUser(auth.user)
      await loadWorkspace()
    } catch {
      setError('Unable to switch workspace right now.')
    }
  }

  const handleCreateWorkspace = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setCreatingWorkspace(true)
    setError('')

    try {
      const auth = await createWorkspace(createName)
      setCreateName('')
      setSession(auth.access_token, auth.user)
      setUser(auth.user)
      await loadWorkspace()
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Unable to create workspace.')
    } finally {
      setCreatingWorkspace(false)
    }
  }

  const handleInvite = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setInviting(true)
    setError('')

    try {
      const invite = await inviteWorkspaceMember(inviteEmail, inviteRole)
      setInviteEmail('')
      setLastInvite(invite)
      await loadWorkspace()
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Invite failed.')
    } finally {
      setInviting(false)
    }
  }

  const copyInviteLink = async (invite: WorkspaceInvite): Promise<void> => {
    if (!invite.invite_url) return
    try {
      await navigator.clipboard.writeText(invite.invite_url)
    } catch {
      setError('Could not copy invite link. Copy it manually from the field.')
    }
  }

  const handleUpdateRole = async (membershipId: number): Promise<void> => {
    const nextRole = roleDrafts[membershipId]
    if (!nextRole) return

    setError('')
    setUpdatingMemberId(membershipId)
    try {
      await updateWorkspaceMemberRole(membershipId, nextRole)
      await loadWorkspace()
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Unable to update role.')
    } finally {
      setUpdatingMemberId(null)
    }
  }

  const handleRemoveMember = async (membershipId: number): Promise<void> => {
    const confirmed = window.confirm('Remove this member from the workspace?')
    if (!confirmed) return

    setError('')
    setRemovingMemberId(membershipId)

    try {
      await removeWorkspaceMember(membershipId)
      await loadWorkspace()
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Unable to remove member.')
    } finally {
      setRemovingMemberId(null)
    }
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-slate-300">Loading workspace...</main>
  }

  return (
    <AppLayout
      title="Workspace Management"
      subtitle="Manage team access, roles, and active workspace"
      user={user}
    >
      {error ? (
        <p className="rounded-xl border border-rose-500/40 bg-rose-900/20 p-3 text-sm text-rose-300">{error}</p>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-3">
        <div className="glass-card p-4">
          <h3 className="text-lg font-semibold">Active Workspace</h3>
          <p className="mt-2 text-sm text-slate-300">
            {workspace?.current_workspace.name} ({workspace?.current_workspace.slug})
          </p>
          <p className="mt-1 text-xs uppercase tracking-wide text-slate-400">
            Your role: {workspace?.current_workspace.role}
          </p>

          <h4 className="mt-4 text-sm font-semibold text-slate-200">Switch Workspace</h4>
          <div className="mt-2 space-y-2 max-h-60 overflow-y-auto scrollbar-thin pr-1">
            {workspace?.workspaces.map((item) => {
              const isActive = item.id === workspace.current_workspace.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchWorkspace(item.id)}
                  disabled={isActive}
                  className={
                    isActive
                      ? 'w-full rounded-xl border border-sky-400/50 bg-sky-500/10 px-3 py-2 text-left text-sky-300'
                      : 'w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-left text-slate-200 transition hover:border-slate-500'
                  }
                >
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-slate-400">
                    {item.slug} • role: {item.role}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-lg font-semibold">Create Workspace</h3>
          <p className="mt-2 text-sm text-slate-300">
            Spin up a new workspace for another team, project, or decision track.
          </p>

          <form onSubmit={handleCreateWorkspace} className="mt-4 grid gap-3">
            <input
              type="text"
              placeholder="Workspace name"
              value={createName}
              onChange={(event) => setCreateName(event.target.value)}
              disabled={creatingWorkspace}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-slate-100 disabled:opacity-50"
              required
              minLength={2}
            />

            <button
              type="submit"
              disabled={creatingWorkspace}
              className="rounded-xl border border-violet-400/60 bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creatingWorkspace ? 'Creating...' : 'Create and Switch'}
            </button>
          </form>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-lg font-semibold">Invite Member</h3>
          <p className="mt-2 text-sm text-slate-300">
            Owners and admins can generate secure invitation links.
          </p>

          <form onSubmit={handleInvite} className="mt-4 grid gap-3">
            <input
              type="email"
              placeholder="teammate@example.com"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              disabled={!canManageMembers || inviting}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-slate-100 disabled:opacity-50"
              required
            />

            <select
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value as 'admin' | 'analyst' | 'viewer')}
              disabled={!canManageMembers || inviting}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-slate-100 disabled:opacity-50"
            >
              {roleOptions.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={!canManageMembers || inviting}
              className="rounded-xl border border-sky-400/60 bg-gradient-to-r from-blue-500 to-purple-500 px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {inviting ? 'Creating Invite...' : 'Generate Invite Link'}
            </button>
          </form>

          {!canManageMembers ? (
            <p className="mt-3 text-xs text-amber-300">Your current role cannot invite members.</p>
          ) : null}

          {lastInvite?.invite_url ? (
            <div className="mt-4 rounded-xl border border-sky-400/40 bg-sky-900/20 p-3">
              <p className="text-xs uppercase tracking-wide text-sky-300">Latest invite link</p>
              <p className="mt-2 break-all text-xs text-slate-200">{lastInvite.invite_url}</p>
              <button
                type="button"
                onClick={() => copyInviteLink(lastInvite)}
                className="mt-2 rounded-lg border border-slate-600 px-3 py-1 text-xs text-slate-200 hover:border-sky-400/60"
              >
                Copy link
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="glass-card p-4">
        <h3 className="text-lg font-semibold">Workspace Members</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Joined</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {workspace?.members.map((member) => (
                <tr key={member.id} className="border-t border-slate-800">
                  <td className="px-3 py-2">{member.name}</td>
                  <td className="px-3 py-2 text-slate-300">{member.email}</td>
                  <td className="px-3 py-2">
                    {member.role === 'owner' || !canManageMembers ? (
                      <span className="rounded-full border border-slate-700 px-2 py-1 text-xs uppercase tracking-wide text-slate-300">
                        {member.role}
                      </span>
                    ) : (
                      <select
                        value={roleDrafts[member.id] || normalizeRole(member.role)}
                        onChange={(event) =>
                          setRoleDrafts((prev) => ({
                            ...prev,
                            [member.id]: normalizeRole(event.target.value),
                          }))
                        }
                        className="rounded-lg border border-slate-700 bg-slate-950/80 px-2 py-1 text-xs text-slate-100"
                      >
                        {roleOptions.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-400">
                    {new Date(member.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-3 py-2">
                    {member.role === 'owner' || !canManageMembers ? (
                      <span className="text-xs text-slate-500">-</span>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateRole(member.id)}
                          disabled={updatingMemberId === member.id}
                          className="rounded-lg border border-slate-600 px-2 py-1 text-xs text-slate-200 disabled:opacity-50"
                        >
                          {updatingMemberId === member.id ? 'Saving...' : 'Update'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.id)}
                          disabled={removingMemberId === member.id}
                          className="rounded-lg border border-rose-500/50 px-2 py-1 text-xs text-rose-300 disabled:opacity-50"
                        >
                          {removingMemberId === member.id ? 'Removing...' : 'Remove'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass-card p-4">
        <h3 className="text-lg font-semibold">Pending Invites</h3>
        {workspace?.pending_invites?.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Role</th>
                  <th className="px-3 py-2">Expires</th>
                  <th className="px-3 py-2">Invite Link</th>
                </tr>
              </thead>
              <tbody>
                {workspace.pending_invites.map((invite) => (
                  <tr key={invite.id} className="border-t border-slate-800">
                    <td className="px-3 py-2 text-slate-200">{invite.email}</td>
                    <td className="px-3 py-2 uppercase text-slate-300">{invite.role}</td>
                    <td className="px-3 py-2 text-slate-400">
                      {new Date(invite.expires_at).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">
                      {invite.invite_url ? (
                        <button
                          type="button"
                          onClick={() => copyInviteLink(invite)}
                          className="rounded-lg border border-sky-500/50 px-2 py-1 text-xs text-sky-300"
                        >
                          Copy invite link
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">n/a</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-400">No active invites.</p>
        )}
      </section>
    </AppLayout>
  )
}
