import { Lead, LeadActivity, Agent, PiezaContenido, ReglaContenido } from '@/types'
import { getAuthHeaders } from '@/lib/auth-context'
import type { Cotizacion } from '@/lib/cotizacion'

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
    const error = await res.json().catch(() => ({}))
    throw new Error(error.error || error.message || `Error ${res.status}: ${res.statusText || 'Request failed'}`)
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

export async function fetchCotizaciones(leadId: string) {
  return fetchJSON<{ cotizaciones: Cotizacion[]; falta_migracion?: boolean }>(`${BASE}/leads/${leadId}/cotizaciones`)
}

export async function guardarCotizacion(leadId: string, c: Cotizacion) {
  const { cotizacion } = await fetchJSON<{ cotizacion: Cotizacion }>(`${BASE}/leads/${leadId}/cotizaciones`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c),
  })
  return cotizacion
}

/** La marca enviada y pasa el lead a «Cotizado» (activa su seguimiento). Solo cuando la persona ya la mandó. */
export async function marcarCotizacionEnviada(leadId: string, cotizacionId: string, aunConPendientes = false) {
  return fetchJSON<{ cotizacion: Cotizacion; lead: Lead }>(`${BASE}/leads/${leadId}/cotizaciones`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accion: 'enviar', id: cotizacionId, aun_con_pendientes: aunConPendientes }),
  })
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

export async function fetchProperty(id: string) {
  const { property } = await fetchJSON<{ property: Record<string, unknown> }>(`${BASE}/properties?id=${id}`)
  return property
}

export async function patchProperty(id: string, updates: Record<string, unknown>) {
  const { property } = await fetchJSON<{ property: Record<string, unknown> }>(`${BASE}/properties`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return property
}

export async function deletePropertyApi(id: string) {
  await fetchJSON(`${BASE}/properties?id=${id}`, { method: 'DELETE' })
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

export async function deleteAgentPermanent(id: string) {
  await fetchJSON<{ deleted: boolean }>(`${BASE}/agents/${id}?permanent=true`, { method: 'DELETE' })
}

export async function fetchAgent(id: string) {
  return fetchJSON<{ agent: Agent; stats: { leadsCount: number } }>(`${BASE}/agents/${id}`)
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

export async function sendManualFollowUp(leadIds: string[], message: string, scheduledAt?: string) {
  return fetchJSON<{ success: boolean; created: number }>(`${BASE}/follow-ups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'send_manual', lead_ids: leadIds, message, scheduled_at: scheduledAt }),
  })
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

export async function patchRegistro(obraId: string, id: string, updates: Record<string, unknown>) {
  const { registro } = await fetchJSON<{ registro: any }>(`${BASE}/obras/${obraId}/registros`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return registro
}

export async function deleteRegistro(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/registros`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

// --- Obras PRO ---

// Documentos
export async function fetchObraDocumentos(obraId: string, tipo?: string) {
  const params = new URLSearchParams()
  if (tipo) params.set('tipo', tipo)
  const { documentos } = await fetchJSON<{ documentos: any[] }>(`${BASE}/obras/${obraId}/documentos?${params}`)
  return documentos
}

export async function createObraDocumento(obraId: string, data: Record<string, unknown>) {
  const { documento } = await fetchJSON<{ documento: any }>(`${BASE}/obras/${obraId}/documentos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return documento
}

export async function deleteObraDocumento(obraId: string, docId: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/documentos?id=${docId}`, { method: 'DELETE' })
}

// Proveedores
export async function fetchObraProveedores(obraId: string) {
  const { proveedores } = await fetchJSON<{ proveedores: any[] }>(`${BASE}/obras/${obraId}/proveedores`)
  return proveedores
}

export async function createObraProveedor(obraId: string, data: Record<string, unknown>) {
  const { proveedor } = await fetchJSON<{ proveedor: any }>(`${BASE}/obras/${obraId}/proveedores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return proveedor
}

export async function patchObraProveedor(obraId: string, id: string, updates: Record<string, unknown>) {
  const { proveedor } = await fetchJSON<{ proveedor: any }>(`${BASE}/obras/${obraId}/proveedores`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return proveedor
}

export async function deleteObraProveedor(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/proveedores`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

// Entregas
export async function fetchObraEntregas(obraId: string, filters?: { estado?: string; proveedor_id?: string }) {
  const params = new URLSearchParams()
  if (filters?.estado) params.set('estado', filters.estado)
  if (filters?.proveedor_id) params.set('proveedor_id', filters.proveedor_id)
  const { entregas } = await fetchJSON<{ entregas: any[] }>(`${BASE}/obras/${obraId}/entregas?${params}`)
  return entregas
}

export async function createObraEntrega(obraId: string, data: Record<string, unknown>) {
  const { entrega } = await fetchJSON<{ entrega: any }>(`${BASE}/obras/${obraId}/entregas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return entrega
}

export async function patchObraEntrega(obraId: string, id: string, updates: Record<string, unknown>) {
  const { entrega } = await fetchJSON<{ entrega: any }>(`${BASE}/obras/${obraId}/entregas`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return entrega
}

export async function deleteObraEntrega(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/entregas`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

// Pagos
export async function fetchObraPagos(obraId: string, filters?: { estado?: string; proveedor_id?: string }) {
  const params = new URLSearchParams()
  if (filters?.estado) params.set('estado', filters.estado)
  if (filters?.proveedor_id) params.set('proveedor_id', filters.proveedor_id)
  const { pagos, summary } = await fetchJSON<{ pagos: any[]; summary: { total_pagado: number; total_pendiente: number; total_vencido: number } }>(`${BASE}/obras/${obraId}/pagos?${params}`)
  return { pagos, summary }
}

export async function createObraPago(obraId: string, data: Record<string, unknown>) {
  const { pago } = await fetchJSON<{ pago: any }>(`${BASE}/obras/${obraId}/pagos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return pago
}

export async function patchObraPago(obraId: string, id: string, updates: Record<string, unknown>) {
  const { pago } = await fetchJSON<{ pago: any }>(`${BASE}/obras/${obraId}/pagos`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return pago
}

export async function deleteObraPago(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/pagos`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

// Personal
export async function fetchObraPersonal(obraId: string) {
  const { personal } = await fetchJSON<{ personal: any[] }>(`${BASE}/obras/${obraId}/personal`)
  return personal
}

export async function createObraPersonal(obraId: string, data: Record<string, unknown>) {
  const { trabajador } = await fetchJSON<{ trabajador: any }>(`${BASE}/obras/${obraId}/personal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return trabajador
}

export async function patchObraPersonal(obraId: string, id: string, updates: Record<string, unknown>) {
  const { trabajador } = await fetchJSON<{ trabajador: any }>(`${BASE}/obras/${obraId}/personal`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return trabajador
}

export async function deleteObraPersonal(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/personal`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

// Asistencia
export async function fetchObraAsistencia(obraId: string, filters?: { fecha?: string; personal_id?: string }) {
  const params = new URLSearchParams()
  if (filters?.fecha) params.set('fecha', filters.fecha)
  if (filters?.personal_id) params.set('personal_id', filters.personal_id)
  const { asistencia } = await fetchJSON<{ asistencia: any[] }>(`${BASE}/obras/${obraId}/asistencia?${params}`)
  return asistencia
}

export async function upsertObraAsistencia(obraId: string, data: Record<string, unknown>) {
  const { registro } = await fetchJSON<{ registro: any }>(`${BASE}/obras/${obraId}/asistencia`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return registro
}

export async function deleteObraAsistencia(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/asistencia`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
}

// Checklists
export async function fetchObraChecklists(obraId: string, faseId?: string) {
  const params = new URLSearchParams()
  if (faseId) params.set('fase_id', faseId)
  const { checklists } = await fetchJSON<{ checklists: any[] }>(`${BASE}/obras/${obraId}/checklists?${params}`)
  return checklists
}

export async function createObraChecklist(obraId: string, data: Record<string, unknown>) {
  const { checklist } = await fetchJSON<{ checklist: any }>(`${BASE}/obras/${obraId}/checklists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return checklist
}

export async function patchObraChecklist(obraId: string, id: string, updates: Record<string, unknown>) {
  const { checklist } = await fetchJSON<{ checklist: any }>(`${BASE}/obras/${obraId}/checklists`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...updates }),
  })
  return checklist
}

export async function deleteObraChecklist(obraId: string, id: string) {
  await fetchJSON(`${BASE}/obras/${obraId}/checklists`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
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

// --- Admin Airbnb PRO ---

// Inventario
export async function fetchAdminInventario(propiedadId?: string, categoria?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (categoria) params.set('categoria', categoria)
  return fetchJSON<{ inventario: any[]; summary: any }>(`${BASE}/admin-airbnb/inventario?${params}`)
}
export async function createAdminInventario(data: Record<string, unknown>) {
  return fetchJSON<{ item: any }>(`${BASE}/admin-airbnb/inventario`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminInventario(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ item: any }>(`${BASE}/admin-airbnb/inventario`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminInventario(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/inventario?id=${id}`, { method: 'DELETE' })
}

// Unidades
export async function fetchAdminUnidades(propiedadId?: string, estado?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (estado) params.set('estado', estado)
  return fetchJSON<{ unidades: any[]; summary: any }>(`${BASE}/admin-airbnb/unidades?${params}`)
}
export async function createAdminUnidad(data: Record<string, unknown>) {
  return fetchJSON<{ unidad: any }>(`${BASE}/admin-airbnb/unidades`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminUnidad(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ unidad: any }>(`${BASE}/admin-airbnb/unidades`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminUnidad(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/unidades?id=${id}`, { method: 'DELETE' })
}

// Documentos Admin
export async function fetchAdminDocumentos(propiedadId?: string, tipo?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (tipo) params.set('tipo', tipo)
  return fetchJSON<{ documentos: any[] }>(`${BASE}/admin-airbnb/documentos?${params}`)
}
export async function createAdminDocumento(data: Record<string, unknown>) {
  return fetchJSON<{ documento: any }>(`${BASE}/admin-airbnb/documentos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminDocumento(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ documento: any }>(`${BASE}/admin-airbnb/documentos`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminDocumento(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/documentos?id=${id}`, { method: 'DELETE' })
}

// Pagos Servicios
export async function fetchAdminPagosServicios(propiedadId?: string, servicio?: string, estado?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (servicio) params.set('servicio', servicio)
  if (estado) params.set('estado', estado)
  return fetchJSON<{ pagos: any[]; summary: any }>(`${BASE}/admin-airbnb/pagos-servicios?${params}`)
}
export async function createAdminPagoServicio(data: Record<string, unknown>) {
  return fetchJSON<{ pago: any }>(`${BASE}/admin-airbnb/pagos-servicios`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminPagoServicio(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ pago: any }>(`${BASE}/admin-airbnb/pagos-servicios`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminPagoServicio(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/pagos-servicios?id=${id}`, { method: 'DELETE' })
}

// Mantenimiento
export async function fetchAdminMantenimiento(propiedadId?: string, tipo?: string, estado?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (tipo) params.set('tipo', tipo)
  if (estado) params.set('estado', estado)
  return fetchJSON<{ mantenimientos: any[]; proximos: any[] }>(`${BASE}/admin-airbnb/mantenimiento?${params}`)
}
export async function createAdminMantenimiento(data: Record<string, unknown>) {
  return fetchJSON<{ mantenimiento: any }>(`${BASE}/admin-airbnb/mantenimiento`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminMantenimiento(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ mantenimiento: any }>(`${BASE}/admin-airbnb/mantenimiento`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminMantenimiento(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/mantenimiento?id=${id}`, { method: 'DELETE' })
}

// Personal Admin
export async function fetchAdminPersonal(propiedadId?: string, rol?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (rol) params.set('rol', rol)
  return fetchJSON<{ personal: any[] }>(`${BASE}/admin-airbnb/personal?${params}`)
}
export async function createAdminPersonal(data: Record<string, unknown>) {
  return fetchJSON<{ persona: any }>(`${BASE}/admin-airbnb/personal`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminPersonal(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ persona: any }>(`${BASE}/admin-airbnb/personal`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminPersonal(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/personal?id=${id}`, { method: 'DELETE' })
}

// Novedades
export async function fetchAdminNovedades(propiedadId?: string, tipo?: string) {
  const params = new URLSearchParams()
  if (propiedadId) params.set('propiedad_id', propiedadId)
  if (tipo) params.set('tipo', tipo)
  return fetchJSON<{ novedades: any[] }>(`${BASE}/admin-airbnb/novedades?${params}`)
}
export async function createAdminNovedad(data: Record<string, unknown>) {
  return fetchJSON<{ novedad: any }>(`${BASE}/admin-airbnb/novedades`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
}
export async function patchAdminNovedad(id: string, updates: Record<string, unknown>) {
  return fetchJSON<{ novedad: any }>(`${BASE}/admin-airbnb/novedades`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }) })
}
export async function deleteAdminNovedad(id: string) {
  await fetchJSON(`${BASE}/admin-airbnb/novedades?id=${id}`, { method: 'DELETE' })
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

export async function generateCaption(data: {
  property_data: Record<string, unknown>
  content_type: string
  tone: string
}) {
  return fetchJSON<{ success: boolean; captions: { text: string; hashtags: string[] }[] }>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'generate_caption', ...data }),
  })
}

export async function publishPost(data: {
  platform: string
  content_type: string
  caption: string
  media_urls: string[]
  property_id?: string
  property_name?: string
  property_source?: string
}) {
  return fetchJSON<{ success: boolean; result: any }>(`${BASE}/post-pro/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// --- Schedule ---
export async function schedulePublication(data: {
  propiedad_source: string; propiedad_id: string; propiedad_nombre: string
  tipo: string; caption: string; media_urls: string[]
  plataformas: string[]; fecha_programada: string
}) {
  return fetchJSON<{ success: boolean; scheduled: any }>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'schedule_publication', ...data }),
  })
}

export async function cancelScheduled(id: string) {
  return fetchJSON<{ success: boolean }>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'cancel_scheduled', id }),
  })
}

export async function getScheduledPosts() {
  return fetchJSON<{ success: boolean; scheduled: any[] }>(`${BASE}/post-pro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get_scheduled' }),
  })
}

// --- Campaigns ---
export async function fetchCampaigns() {
  return fetchJSON<{ success: boolean; campaigns: any[] }>(`${BASE}/post-pro/ads`)
}

export async function createCampaign(data: any) {
  return fetchJSON<{ success: boolean; campaign: any }>(`${BASE}/post-pro/ads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create_campaign', ...data }),
  })
}

export async function pauseCampaign(id: string) {
  return fetchJSON<{ success: boolean }>(`${BASE}/post-pro/ads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'pause_campaign', id }),
  })
}

export async function deleteCampaign(id: string) {
  return fetchJSON<{ success: boolean }>(`${BASE}/post-pro/ads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'delete_campaign', id }),
  })
}

export async function resumeCampaign(id: string) {
  return fetchJSON<{ success: boolean }>(`${BASE}/post-pro/ads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'resume_campaign', id }),
  })
}

// --- 321 AdsBoom ---
export async function fetchAdsBoom() {
  return fetchJSON<{ success: boolean; campaigns: any[] }>(`${BASE}/ads-manager`)
}
// NOTIFICACIONES Y REGISTRO DE REUNIONES
export async function fetchNotificaciones() {
  return fetchJSON<{ notificaciones: any[]; sin_leer: number }>(`${BASE}/notificaciones`)
}
export async function accionNotificaciones(datos: { ids?: string[]; todas?: boolean }) {
  return fetchJSON(`${BASE}/notificaciones`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}
export async function crearNotificacion(datos: { nivel: string; titulo: string; detalle?: string; departamento?: string; opciones?: string }) {
  return fetchJSON(`${BASE}/notificaciones`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}
export async function fetchReuniones(id?: string) {
  return fetchJSON<any>(`${BASE}/reuniones${id ? `?id=${encodeURIComponent(id)}` : ''}`)
}
export async function marcarTareaReunion(id: string, indice: number, hecha: boolean) {
  return fetchJSON(`${BASE}/reuniones`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, indice, hecha }) })
}

// AGENTES IA (gerentes por departamento y Super Agente)
export async function fetchAgente(conversacionId?: string) {
  return fetchJSON<any>(`${BASE}/agente${conversacionId ? `?conversacion_id=${encodeURIComponent(conversacionId)}` : ''}`)
}
export async function preguntarAgente(datos: { mensaje: string; pantalla: string; conversacion_id?: string | null; departamento?: string; registro?: unknown }) {
  return fetchJSON<{ conversacion_id: string; respuesta: string; acciones: { tipo: string; detalle: string }[]; departamento: string; cargo: string }>(`${BASE}/agente`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos),
  })
}

// ADSBOOM IA · planes con aprobación previa y administrador de anuncios (métricas de Meta en vivo)
export async function fetchAdsBoomPlanes() {
  return fetchJSON<{ planes: any[] }>(`${BASE}/adsboom`)
}
export async function fetchAdsBoomPlan(id: string) {
  return fetchJSON<{ plan: any }>(`${BASE}/adsboom?id=${encodeURIComponent(id)}`)
}
export async function accionAdsBoomIA<T = any>(action: string, data: Record<string, unknown> = {}) {
  return fetchJSON<T>(`${BASE}/adsboom`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...data }),
  })
}
export async function fetchCuentasMeta() {
  return fetchJSON<{ cuentas: import('@/lib/meta-cuentas').CuentaMeta[] }>(`${BASE}/meta/cuentas`)
}
export async function fetchActivosCuentaMeta(cuenta: string) {
  return fetchJSON<import('@/lib/meta-cuentas').ActivosCuenta & { cuenta: string }>(`${BASE}/meta/cuentas?cuenta=${encodeURIComponent(cuenta)}`)
}
export async function fetchAdsMetricas(rango: string, nivel = 'campaign', padre?: string, cuenta?: string) {
  const qs = new URLSearchParams({ rango, nivel, ...(padre ? { padre } : {}), ...(cuenta ? { cuenta } : {}) })
  return fetchJSON<any>(`${BASE}/adsboom/metricas?${qs}`)
}
export async function cambiarEstadoMeta(id: string, estado: 'ACTIVE' | 'PAUSED') {
  return fetchJSON<{ ok: boolean }>(`${BASE}/adsboom/metricas`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, estado }),
  })
}

export function adsBoomAction(action: string, data: any = {}) {
  return fetchJSON<any>(`${BASE}/ads-manager`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  })
}

// --- Media Upload (temp) ---
export async function uploadMediaTemp(url: string, filename?: string) {
  return fetchJSON<{ success: boolean; publicUrl: string; storagePath: string; size: number }>(`${BASE}/post-pro/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, filename }),
  })
}

export async function deleteMediaTemp(path: string) {
  return fetchJSON<{ success: boolean }>(`${BASE}/post-pro/upload?path=${encodeURIComponent(path)}`, {
    method: 'DELETE',
  })
}

// --- Reports Post PRO ---
export async function fetchPostProReport(period: string, from?: string, to?: string) {
  const params = new URLSearchParams({ period })
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  return fetchJSON<any>(`${BASE}/reports/post-pro?${params}`)
}

// --- Catálogo 321 ---
export async function fetchCatalogo321(categoria?: string) {
  const qs = categoria ? `?categoria=${categoria}` : ''
  const { products } = await fetchJSON<{ products: any[] }>(`${BASE}/catalogo-321${qs}`)
  return products
}
export async function fetchCatalogo321Product(id: string) {
  const { product } = await fetchJSON<{ product: any }>(`${BASE}/catalogo-321?id=${id}`)
  return product
}
export async function createCatalogo321(data: any) {
  const { product } = await fetchJSON<{ product: any }>(`${BASE}/catalogo-321`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
  return product
}
export async function updateCatalogo321(id: string, updates: any) {
  const { product } = await fetchJSON<{ product: any }>(`${BASE}/catalogo-321`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...updates }),
  })
  return product
}
export async function deleteCatalogo321(id: string) {
  return fetchJSON(`${BASE}/catalogo-321?id=${id}`, { method: 'DELETE' })
}

// --- ROI Units ---
export interface RoiUnit {
  id: string
  nombre: string
  precio: number
  metros_cuadrados: number
  tarifa_noche_sugerida: number | null
  orden: number
  activo: boolean
  imagenes: string[]
  created_at?: string
}

/** Convert any Google Drive share link to a direct-embeddable image URL */
export function driveToDirectUrl(url: string): string {
  // Match: https://drive.google.com/file/d/FILE_ID/...
  const match = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
  if (match) return `https://lh3.googleusercontent.com/d/${match[1]}`
  // Match: https://drive.google.com/open?id=FILE_ID
  const match2 = url.match(/drive\.google\.com\/open\?id=([^&]+)/)
  if (match2) return `https://lh3.googleusercontent.com/d/${match2[1]}`
  return url // Return as-is if not a Drive link
}

export async function fetchRoiUnits(includeInactive = false) {
  const qs = includeInactive ? '?include_inactive=true' : ''
  const { units } = await fetchJSON<{ units: RoiUnit[] }>(`${BASE}/roi-units${qs}`)
  return units
}

export async function createRoiUnit(data: Omit<RoiUnit, 'id' | 'created_at'>) {
  const { unit } = await fetchJSON<{ unit: RoiUnit }>(`${BASE}/roi-units`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return unit
}

export async function updateRoiUnit(id: string, updates: Partial<Omit<RoiUnit, 'id' | 'created_at'>>) {
  const { unit } = await fetchJSON<{ unit: RoiUnit }>(`${BASE}/roi-units/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
  return unit
}

export async function deleteRoiUnit(id: string) {
  await fetchJSON(`${BASE}/roi-units/${id}`, { method: 'DELETE' })
}

// CONTENIDO IA
export async function fetchContenidoIA(desde: string, hasta: string) {
  const qs = new URLSearchParams({ desde, hasta })
  return fetchJSON<{ piezas: PiezaContenido[]; por_aprobar: PiezaContenido[]; reglas: ReglaContenido[]; en_proceso?: PiezaContenido[] }>(
    `${BASE}/contenido-ia?${qs}`
  )
}

export async function accionContenidoIA<T = any>(action: string, data: Record<string, unknown> = {}) {
  return fetchJSON<T>(`${BASE}/contenido-ia`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  })
}

// MARKETING IA · ESTRATEGIA (Director de marketing)
export async function fetchEstrategia(mes: string) {
  return fetchJSON<any>(`${BASE}/marketing-ia/estrategia?mes=${encodeURIComponent(mes)}`)
}

export async function accionEstrategia<T = any>(action: string, data: Record<string, unknown> = {}) {
  return fetchJSON<T>(`${BASE}/marketing-ia/estrategia`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  })
}

// PANEL DE CONTROL (superadmin)
export async function fetchPanel() {
  return fetchJSON<any>(`${BASE}/panel`)
}
export async function fetchLecturaAnuncios() {
  return fetchJSON<any>(`${BASE}/anuncios/lectura`)
}
export async function leerAnunciosAhora() {
  return fetchJSON<any>(`${BASE}/anuncios/lectura`, { method: 'POST' })
}
export async function fetchEjecucion() {
  return fetchJSON<any>(`${BASE}/panel/ejecucion`)
}
export async function cambiarAutomatizacion(clave: string, activa: boolean, config?: unknown) {
  return fetchJSON(`${BASE}/panel`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clave, activa, config }) })
}

// NOTICIAS
export async function fetchNoticias(categoria?: string) {
  return fetchJSON<any>(`${BASE}/noticias${categoria ? `?categoria=${categoria}` : ''}`)
}
export async function marcarNoticiaUsada(id: string, usada: boolean) {
  return fetchJSON(`${BASE}/noticias`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, usada }) })
}

// INTELIGENCIA DE MERCADO: avaluos, estudio de mercado e Index 321
export async function fetchAvaluos() {
  return fetchJSON<any>(`${BASE}/avaluo`)
}
export async function fetchAvaluo(id: string) {
  return fetchJSON<any>(`${BASE}/avaluo?id=${id}`)
}
export async function fetchTasaBCE() {
  return fetchJSON<{ tasa_pct: number; periodo: string; fuente: string }>(`${BASE}/avaluo/tasa-bce`)
}
export async function emitirAvaluo(datos: unknown) {
  return fetchJSON<any>(`${BASE}/avaluo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}
// ── MUNICIPIO: predio, lotes y valor del suelo (datos abiertos del DMQ)
export async function consultarPredioMunicipio(q: { lat?: number; lon?: number; direccion?: string; clave?: string; metros_terreno?: number; sri?: boolean }) {
  const p = new URLSearchParams()
  if (q.lat !== undefined && q.lon !== undefined) { p.set('lat', String(q.lat)); p.set('lon', String(q.lon)) }
  if (q.direccion) p.set('direccion', q.direccion)
  if (q.clave) p.set('clave', q.clave)
  if (q.metros_terreno) p.set('metros_terreno', String(q.metros_terreno))
  if (q.sri) p.set('sri', '1')
  return fetchJSON<any>(`${BASE}/municipio/predio?${p.toString()}`)
}
export async function fetchParroquiasMunicipio() {
  return fetchJSON<any>(`${BASE}/municipio/lotes`)
}
export async function buscarLotesMunicipio(filtros: unknown) {
  return fetchJSON<any>(`${BASE}/municipio/lotes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(filtros) })
}
export async function fetchPrediosMarcados() {
  return fetchJSON<any>(`${BASE}/municipio/marcados`)
}
export async function accionPredioMarcado(cuerpo: Record<string, unknown>) {
  return fetchJSON<any>(`${BASE}/municipio/marcados`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
}
export async function fetchSueloMunicipio() {
  return fetchJSON<any>(`${BASE}/municipio/suelo`)
}

export async function fetchHistoricoSuelo() {
  return fetchJSON<import('./municipio-historico').HistoricoSuelo>(`${BASE}/municipio/historico`)
}

export async function fetchNormativaPredio(q: { lat?: number; lon?: number; direccion?: string; metros_terreno?: number }) {
  const p = new URLSearchParams()
  if (q.lat !== undefined && q.lon !== undefined) { p.set('lat', String(q.lat)); p.set('lon', String(q.lon)) }
  if (q.direccion) p.set('direccion', q.direccion)
  if (q.metros_terreno) p.set('metros_terreno', String(q.metros_terreno))
  return fetchJSON<any>(`${BASE}/avaluo/normativa?${p.toString()}`)
}
export async function buscarComparables(datos: unknown) {
  return fetchJSON<any>(`${BASE}/avaluo/comparables`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}
export async function leerFotosAvaluo(datos: unknown) {
  return fetchJSON<any>(`${BASE}/avaluo/fotos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}
export async function firmarAvaluo(id: string, anular = false, motivo?: string) {
  return fetchJSON<any>(`${BASE}/avaluo`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, anular, ...(motivo ? { motivo } : {}) }) })
}
export async function fetchMercado() {
  return fetchJSON<any>(`${BASE}/mercado`)
}
export async function accionMercado(datos: unknown) {
  return fetchJSON<any>(`${BASE}/mercado`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}

// OBRAS PRO
export async function fetchObraPro(id: string) {
  return fetchJSON<any>(`${BASE}/obras/${id}/pro`)
}
export async function accionObraPro(id: string, cuerpo: unknown) {
  return fetchJSON<any>(`${BASE}/obras/${id}/pro`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
}
export async function actualizarObraPro(id: string, cuerpo: unknown) {
  return fetchJSON<any>(`${BASE}/obras/${id}/pro`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
}

export async function accionObraIA(id: string, cuerpo: unknown) {
  return fetchJSON<any>(`${BASE}/obras/${id}/ia`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
}
export async function fetchPanelObras() {
  return fetchJSON<any>(`${BASE}/obras/panel`)
}

// DOCUMENTOS (plantillas + redacción con IA)
export async function fetchDocumentos() {
  return fetchJSON<any>(`${BASE}/documentos`)
}
export async function generarDocumento(datos: unknown) {
  return fetchJSON<any>(`${BASE}/documentos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}

// INDEX 321 (termómetro del mercado)
export async function fetchInversion() {
  return fetchJSON<{ filas: import('./inversion').FilaZona[] }>(`${BASE}/inversion`)
}
export async function fetchIndexMercado() {
  return fetchJSON<any>(`${BASE}/index-mercado`)
}
export async function actualizarIndex(parte?: string, sectores?: string[]) {
  return fetchJSON<any>(`${BASE}/index-mercado`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ parte, sectores }) })
}

// PROSPECCIÓN
export async function fetchProspeccion(estado?: string) {
  return fetchJSON<any>(`${BASE}/prospeccion${estado ? `?estado=${estado}` : ''}`)
}
export async function accionProspeccion(datos: unknown) {
  return fetchJSON<any>(`${BASE}/prospeccion`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
}
