import { Lead, LeadActivity, Agent } from '@/types'
import { getAuthHeaders } from '@/lib/auth-context'

const BASE = '/api'

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const authHeaders = await getAuthHeaders()
  const merged: RequestInit = {
    ...options,
    headers: {
      ...authHeaders,
      ...options?.headers,
    },
  }
  const res = await fetch(url, merged)
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(error.error || 'Request failed')
  }
  return res.json()
}

// LEADS
export async function fetchLeads(filters?: Record<string, string>) {
  const params = new URLSearchParams()
  if (filters) {
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v)
    })
  }
  const qs = params.toString()
  const { leads } = await fetchJSON<{ leads: Lead[] }>(`${BASE}/leads${qs ? `?${qs}` : ''}`)
  return leads
}

export async function fetchLead(id: string) {
  const { lead, activities } = await fetchJSON<{ lead: Lead; activities: LeadActivity[] }>(
    `${BASE}/leads/${id}`
  )
  return { lead, activities }
}

export async function createNewLead(data: Partial<Lead>) {
  const { lead } = await fetchJSON<{ lead: Lead }>(`${BASE}/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return lead
}

export async function patchLead(id: string, updates: Partial<Lead>) {
  const { lead } = await fetchJSON<{ lead: Lead }>(`${BASE}/leads/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  return lead
}

export async function addActivity(leadId: string, activity: { type: string; description?: string; metadata?: Record<string, unknown> }) {
  const { activity: result } = await fetchJSON<{ activity: LeadActivity }>(`${BASE}/leads/${leadId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(activity),
  })
  return result
}

export async function removeLeadApi(id: string) {
  await fetchJSON(`${BASE}/leads/${id}`, { method: 'DELETE' })
}

// PROPERTIES & PROJECTS
export async function fetchProperties() {
  const { properties } = await fetchJSON<{ properties: Record<string, unknown>[] }>(`${BASE}/properties`)
  return properties
}

export async function createProperty(data: Record<string, unknown>) {
  const { property } = await fetchJSON<{ property: Record<string, unknown> }>(`${BASE}/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'property', data }),
  })
  return property
}

export async function createProject(data: Record<string, unknown>) {
  const { project } = await fetchJSON<{ project: Record<string, unknown> }>(`${BASE}/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'project', data }),
  })
  return project
}

export async function fetchProjects() {
  const { projects } = await fetchJSON<{ projects: Record<string, unknown>[] }>(`${BASE}/properties?type=projects`)
  return projects
}

// DASHBOARD
export async function fetchDashboard() {
  const { metrics } = await fetchJSON<{ metrics: Record<string, unknown> }>(`${BASE}/dashboard`)
  return metrics
}

// AGENTS
export async function fetchAgents() {
  const { agents } = await fetchJSON<{ agents: Agent[] }>(`${BASE}/agents`)
  return agents
}

export async function createAgent(data: { email: string; password: string; nombre: string; role?: string }) {
  const { agent } = await fetchJSON<{ agent: Agent }>(`${BASE}/agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return agent
}

export async function updateAgent(id: string, updates: Partial<Agent>) {
  const { agent } = await fetchJSON<{ agent: Agent }>(`${BASE}/agents/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  return agent
}

export async function deactivateAgent(id: string) {
  const { agent } = await fetchJSON<{ agent: Agent }>(`${BASE}/agents/${id}`, { method: 'DELETE' })
  return agent
}

// RETELL AI CALLS
export async function createRetellCall(leadId: string) {
  const { call_id, status } = await fetchJSON<{ call_id: string; status: string }>(`${BASE}/retell/call`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lead_id: leadId }),
  })
  return { call_id, status }
}

// CATALOGO
export async function searchCatalog(q: string, categoria?: string) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (categoria) params.set('categoria', categoria)
  const { items } = await fetchJSON<{ items: any[] }>(`${BASE}/catalogo?${params.toString()}`)
  return items
}

export async function getCatalogCategories() {
  const { categories } = await fetchJSON<{ categories: { name: string; count: number }[] }>(`${BASE}/catalogo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'categories' }),
  })
  return categories
}

// FOLLOW-UPS
export async function fetchFollowUps(status?: string) {
  const qs = status ? `?status=${status}` : ''
  const { followUps } = await fetchJSON<{ followUps: any[] }>(`${BASE}/follow-ups${qs}`)
  return followUps
}

export async function activateSequence(leadId: string, sequenceId: string, steps: { day: number; message: string }[]) {
  const { followUps } = await fetchJSON<{ followUps: any[] }>(`${BASE}/follow-ups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lead_id: leadId, sequence_id: sequenceId, steps }),
  })
  return followUps
}

export async function markFollowUpSent(id: string) {
  const { followUp } = await fetchJSON<{ followUp: any }>(`${BASE}/follow-ups/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'sent' }),
  })
  return followUp
}

export async function cancelFollowUp(id: string) {
  const { followUp } = await fetchJSON<{ followUp: any }>(`${BASE}/follow-ups/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'cancelled' }),
  })
  return followUp
}

export async function removeFromSequence(leadId: string) {
  await fetchJSON(`${BASE}/follow-ups?lead_id=${leadId}`, { method: 'DELETE' })
}
