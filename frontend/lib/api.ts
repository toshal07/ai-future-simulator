import axios from 'axios'

import { getToken } from './auth'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export type AuthPayload = {
  access_token: string
  token_type: string
  user: {
    id: number
    name: string
    email: string
    team_id: number
    team_name: string
    role: string
  }
}

export type SimulationPayload = {
  decision_type: string
  investment_amount: number
  location: string
  time_horizon: number
  decision_description: string
}

export type SimulationDetail = {
  id: number
  team_id: number
  created_by: string
  decision_type: string
  location: string
  time_horizon: number
  created_at: string
  analysis: {
    opportunity_score: number
    risk_score: number
    competition_analysis: string
    market_potential: string
    recommendation_summary: string
    key_insights: string[]
  }
  simulation: {
    iterations: number
    success_probability: number
    failure_probability: number
    risk_score: number
    confidence_level: number
    distribution: {
      bins: number[]
      counts: number[]
    }
  }
  scenarios: {
    best_case: string
    most_likely: string
    worst_case: string
  }
  insights: {
    summary: string
    key_insights: string[]
    confidence_signal: string
    n8n_alert?: {
      attempted: boolean
      sent: boolean
      reason: string
      threshold: number
      risk_score: number
      status_code?: number
    }
  }
  rag_context: string[]
}

export type SimulationListItem = {
  id: number
  team_id: number
  created_by: string
  decision_type: string
  location: string
  created_at: string
  success_probability: number
  risk_score: number
}

export type WorkspaceRole = 'owner' | 'admin' | 'analyst' | 'viewer'

export type WorkspaceSummary = {
  id: number
  name: string
  slug: string
  role: WorkspaceRole | string
}

export type WorkspaceMember = {
  id: number
  user_id: number
  name: string
  email: string
  role: WorkspaceRole | string
  created_at: string
}

export type WorkspaceInvite = {
  id: number
  email: string
  role: WorkspaceRole | string
  status: string
  token: string
  created_at: string
  expires_at: string
  invite_url?: string
}

export type WorkspaceResponse = {
  current_workspace: WorkspaceSummary
  workspaces: WorkspaceSummary[]
  members: WorkspaceMember[]
  pending_invites: WorkspaceInvite[]
}

export async function signup(name: string, email: string, password: string): Promise<AuthPayload> {
  const response = await api.post('/api/signup', { name, email, password })
  return response.data
}

export async function login(email: string, password: string): Promise<AuthPayload> {
  const response = await api.post('/api/login', { email, password })
  return response.data
}

export async function fetchWorkspace(): Promise<WorkspaceResponse> {
  const response = await api.get('/api/workspace')
  return response.data
}

export async function switchWorkspace(teamId: number): Promise<AuthPayload> {
  const response = await api.post('/api/workspace/switch', { team_id: teamId })
  return response.data
}

export async function createWorkspace(name: string): Promise<AuthPayload> {
  const response = await api.post('/api/workspace/create', { name })
  return response.data
}

export async function inviteWorkspaceMember(
  email: string,
  role: 'admin' | 'analyst' | 'viewer',
): Promise<WorkspaceInvite> {
  const response = await api.post('/api/workspace/invite', { email, role })
  return response.data
}

export async function fetchWorkspaceInvite(token: string): Promise<WorkspaceInvite> {
  const response = await api.get(`/api/workspace/invite/${token}`)
  return response.data
}

export async function acceptWorkspaceInvite(token: string): Promise<AuthPayload> {
  const response = await api.post('/api/workspace/invite/accept', { token })
  return response.data
}

export async function updateWorkspaceMemberRole(
  membershipId: number,
  role: 'admin' | 'analyst' | 'viewer',
): Promise<WorkspaceMember> {
  const response = await api.patch(`/api/workspace/member/${membershipId}`, { role })
  return response.data
}

export async function removeWorkspaceMember(membershipId: number): Promise<void> {
  await api.delete(`/api/workspace/member/${membershipId}`)
}

export async function simulateDecision(payload: SimulationPayload): Promise<SimulationDetail> {
  const response = await api.post('/api/simulate', payload)
  return response.data
}

export async function fetchSimulations(): Promise<SimulationListItem[]> {
  const response = await api.get('/api/simulations')
  return response.data.simulations
}

export async function fetchSimulationById(id: string | number): Promise<SimulationDetail> {
  const response = await api.get(`/api/simulation/${id}`)
  return response.data
}

export async function downloadReport(simulationId: number): Promise<void> {
  const response = await api.get(`/api/report/${simulationId}`, { responseType: 'blob' })
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = `ai-future-simulator-report-${simulationId}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(blobUrl)
}
