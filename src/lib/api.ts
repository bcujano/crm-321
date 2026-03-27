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

// RETELL CALL STATUS (for real-time polling)
export async function getRetellCallStatus(callId: string) {
  return fetchJSON<{
    call_id: string
    status: string
    start_timestamp: number | null
    end_timestamp: number | null
    disconnection_reason: string | null
    duration_ms: number | null
  }>(`${BASE}/retell/status?call_id=${encodeURIComponent(callId)}`)
}

// CITAS (Appointments)
export async function fetchCitas(filters?: { lead_id?: string; estado?: string; upcoming?: boolean }) {
  const params = new URLSearchParams()
  if (filters?.lead_id) params.set('lead_id', filters.lead_id)
  if (filters?.estado) params.set('estado', filters.estado)
  if (filters?.upcoming) params.set('upcoming', 'true')
  const { citas } = await fetchJSON<{ citas: any[] }>(`${BASE}/citas?${params.toString()}`)
  return citas
}

export async function createCitaManual(data: Record<string, unknown>) {
  const { cita } = await fetchJSON<{ cita: any }>(`${BASE}/citas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return cita
}

export async function patchCita(id: string, updates: Record<string, unknown>) {
  const { cita } = await fetchJSON<{ cita: any }>(`${BASE}/citas/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  return cita
}

export async function removeCita(id: string) {
  await fetchJSON(`${BASE}/citas/${id}`, { method: 'DELETE' })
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

// --- Chatwoot ---
export async function getChatwootConversation(phone: string) {
  return fetchJSON(`${BASE}/chatwoot?phone=${encodeURIComponent(phone)}`)
}

export async function sendChatwootMessage(conversationId: number, message: string) {
  return fetchJSON(`${BASE}/chatwoot`, {
    method: 'POST',
    body: JSON.stringify({ conversation_id: conversationId, message }),
  })
}

// --- OBRAS (Seguimiento de Obra) ---
export async function fetchObras() {
  const { obras } = await fetchJSON<{ obras: any[] }>(`${BASE}/obras`)
  return obras
}

export async function fetchObra(id: string) {
  const { obra, stats } = await fetchJSON<{ obra: any; stats: any }>(`${BASE}/obras/${id}`)
  return { obra, stats }
}

export async function createObra(data: Record<string, unknown>) {
  const { obra } = await fetchJSON<{ obra: any }>(`${BASE}/obras`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return obra
}

export async function patchObra(id: string, updates: Record<string, unknown>) {
  const { obra } = await fetchJSON<{ obra: any }>(`${BASE}/obras/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  return obra
}

export async function addRegistro(obraId: string, data: Record<string, unknown>) {
  const { registro } = await fetchJSON<{ registro: any }>(`${BASE}/obras/${obraId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return registro
}

export async function deleteObra(id: string) {
  await fetchJSON(`${BASE}/obras/${id}`, { method: 'DELETE' })
}

// --- Admin Airbnb ---
export async function fetchAdminAirbnb(mes?: string) {
  const qs = mes ? `?mes=${mes}` : ''
  return fetchJSON<any>(`${BASE}/admin-airbnb${qs}`)
}

export async function createAdminAirbnbRecord(type: string, data: Record<string, unknown>) {
  return fetchJSON<any>(`${BASE}/admin-airbnb`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, data }),
  })
}

export async function updateAdminAirbnbRecord(type: string, id: string, data: Record<string, unknown>) {
  return fetchJSON<any>(`${BASE}/admin-airbnb`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, id, data }),
  })
}

export async function deleteAdminAirbnbRecord(type: string, id: string) {
  return fetchJSON<any>(`${BASE}/admin-airbnb?type=${type}&id=${id}`, {
    method: 'DELETE',
  })
}

export async function syncIcal(propiedadId: string, icalUrl: string) {
  return fetchJSON<{ success: boolean; imported: number; skipped: number; total: number }>(
    `${BASE}/admin-airbnb/ical`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ propiedad_id: propiedadId, ical_url: icalUrl }),
    }
  )
}

// POST PRO
export async function fetchPostProData() {
  return fetchJSON<any>(`${BASE}/post-pro`)
}

export async function registerPublication(data: {
  propiedad_source: string
  propiedad_id: string
  propiedad_nombre: string
  tipo: string
  listing_id_postpro?: string
  caption?: string
  publicado_instagram?: boolean
  postpro_url?: string
}) {
  return fetchJSON<any>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'register_publication', ...data }),
  })
}

export async function markPublished(id: string) {
  return fetchJSON<any>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'mark_published', id }),
  })
}

export async function deletePublication(id: string) {
  return fetchJSON<any>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'delete', id }),
  })
}
