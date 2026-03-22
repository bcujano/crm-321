import { getServiceClient } from './supabase'
import { Lead, LeadActivity, LeadStage, ScheduledFollowUp } from '@/types'

const db = () => getServiceClient()

// =============================================
// LEADS
// =============================================

export async function getLeads(filters?: {
  stage?: string
  temperature?: string
  source?: string
  search?: string
}) {
  let query = db().from('leads').select('*').order('created_at', { ascending: false })

  if (filters?.stage && filters.stage !== 'all') {
    query = query.eq('stage', filters.stage)
  }
  if (filters?.temperature && filters.temperature !== 'all') {
    query = query.eq('temperature', filters.temperature)
  }
  if (filters?.source && filters.source !== 'all') {
    query = query.eq('source', filters.source)
  }
  if (filters?.search) {
    query = query.or(
      `nombre.ilike.%${filters.search}%,telefono.ilike.%${filters.search}%,servicio_detalle.ilike.%${filters.search}%`
    )
  }

  const { data, error } = await query
  if (error) throw error
  return data as Lead[]
}

export async function getLeadById(id: string) {
  const { data, error } = await db()
    .from('leads')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as Lead
}

export async function createLead(lead: Partial<Lead>) {
  const { data, error } = await db()
    .from('leads')
    .insert(lead)
    .select()
    .single()
  if (error) throw error
  return data as Lead
}

export async function updateLead(id: string, updates: Partial<Lead>) {
  const { data, error } = await db()
    .from('leads')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data as Lead
}

// =============================================
// ACTIVITIES
// =============================================

export async function getActivities(leadId: string) {
  const { data, error } = await db()
    .from('lead_activities')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as LeadActivity[]
}

export async function createActivity(activity: {
  lead_id: string
  type: string
  description?: string
  metadata?: Record<string, unknown>
}) {
  const { data, error } = await db()
    .from('lead_activities')
    .insert(activity)
    .select()
    .single()
  if (error) throw error
  return data as LeadActivity
}

// =============================================
// FOLLOW-UPS
// =============================================

export async function getScheduledFollowUps(filters?: { status?: string }) {
  let query = db()
    .from('scheduled_follow_ups')
    .select('*, leads(nombre, telefono, stage, temperature)')
    .order('scheduled_at', { ascending: true })

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  const { data, error } = await query
  if (error) throw error
  return data as (ScheduledFollowUp & { leads: Partial<Lead> })[]
}

export async function updateFollowUpStatus(id: string, status: string, sent_at?: string) {
  const updates: Record<string, unknown> = { status }
  if (sent_at) updates.sent_at = sent_at

  const { data, error } = await db()
    .from('scheduled_follow_ups')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// =============================================
// DASHBOARD METRICS
// =============================================

export async function getDashboardMetrics() {
  const { data: leads, error } = await db()
    .from('leads')
    .select('id, stage, temperature, source, presupuesto_estimado, monto_cerrado, proximo_seguimiento')

  if (error) throw error
  if (!leads) return null

  const activeLeads = leads.filter((l) => !l.stage.startsWith('cerrado'))
  const closedWon = leads.filter((l) => l.stage === 'cerrado_ganado')
  const closedLost = leads.filter((l) => l.stage === 'cerrado_perdido')

  const pipelineValue = activeLeads.reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)
  const closedValue = closedWon.reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0)
  const conversionRate = leads.length > 0 ? (closedWon.length / leads.length) * 100 : 0

  const stageBreakdown: Record<string, number> = {}
  for (const l of leads) {
    stageBreakdown[l.stage] = (stageBreakdown[l.stage] || 0) + 1
  }

  const sourceBreakdown: Record<string, number> = {}
  for (const l of activeLeads) {
    sourceBreakdown[l.source] = (sourceBreakdown[l.source] || 0) + 1
  }

  const now = new Date()
  const pendingFollowUps = activeLeads.filter(
    (l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) <= now
  ).length
  const hotLeads = activeLeads.filter((l) => l.temperature === 'caliente').length

  return {
    total_leads: leads.length,
    active_leads: activeLeads.length,
    pipeline_value: pipelineValue,
    closed_won: closedWon.length,
    closed_won_value: closedValue,
    closed_lost: closedLost.length,
    conversion_rate: conversionRate,
    hot_leads: hotLeads,
    pending_follow_ups: pendingFollowUps,
    stage_breakdown: stageBreakdown,
    source_breakdown: sourceBreakdown,
  }
}
