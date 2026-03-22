import { Lead, LeadActivity } from '@/types'

const BASE = '/api'

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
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

// DASHBOARD
export async function fetchDashboard() {
  const { metrics } = await fetchJSON<{ metrics: Record<string, unknown> }>(`${BASE}/dashboard`)
  return metrics
}
