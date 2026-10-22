import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

interface ReportLead {
  id: string
  agent_id: string | null
  stage: string
  presupuesto_estimado: number | null
  monto_cerrado: number | null
  seguimientos_enviados: number | null
  fecha_cierre: string | null
  created_at: string
  source: string | null
}

interface Agent {
  id: string
  nombre: string
}

interface LeadsByStage {
  [stage: string]: number
}

interface AgentMetrics {
  agent_id: string
  agent_name: string
  total_leads: number
  active_leads: number
  pipeline_value: number
  closed_won_count: number
  closed_won_value: number
  closed_lost_count: number
  conversion_rate: number
  follow_ups_done: number
  leads_by_stage: LeadsByStage
}

interface RevenueByMonth {
  month: string
  revenue: number
  deals: number
}

function getPeriodDate(period: string): Date | null {
  const now = new Date()
  switch (period) {
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    case '30d':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    case '90d':
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    case 'all':
      return null
    default:
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  }
}

function isActiveLead(stage: string): boolean {
  return !stage.startsWith('cerrado')
}

function buildAgentMetrics(
  agentId: string,
  agentName: string,
  leads: ReportLead[]
): AgentMetrics {
  const agentLeads = leads.filter((l) => l.agent_id === agentId)
  const activeLeads = agentLeads.filter((l) => isActiveLead(l.stage))
  const closedWon = agentLeads.filter((l) => l.stage === 'cerrado_ganado')
  const closedLost = agentLeads.filter((l) => l.stage === 'cerrado_perdido')
  const totalClosed = closedWon.length + closedLost.length

  const leadsByStage: LeadsByStage = {}
  for (const lead of agentLeads) {
    leadsByStage[lead.stage] = (leadsByStage[lead.stage] || 0) + 1
  }

  return {
    agent_id: agentId,
    agent_name: agentName,
    total_leads: agentLeads.length,
    active_leads: activeLeads.length,
    pipeline_value: activeLeads.reduce(
      (sum, l) => sum + (l.presupuesto_estimado || 0),
      0
    ),
    closed_won_count: closedWon.length,
    closed_won_value: closedWon.reduce(
      (sum, l) => sum + (l.monto_cerrado || 0),
      0
    ),
    closed_lost_count: closedLost.length,
    conversion_rate: totalClosed > 0
      ? Math.round((closedWon.length / totalClosed) * 10000) / 100
      : 0,
    follow_ups_done: agentLeads.reduce(
      (sum, l) => sum + (l.seguimientos_enviados || 0),
      0
    ),
    leads_by_stage: leadsByStage,
  }
}

function buildRevenueByMonth(leads: ReportLead[]): RevenueByMonth[] {
  const wonLeads = leads.filter((l) => l.stage === 'cerrado_ganado' && l.fecha_cierre)
  const monthMap = new Map<string, { revenue: number; deals: number }>()

  for (const lead of wonLeads) {
    const date = new Date(lead.fecha_cierre!)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, { revenue: 0, deals: 0 })
    }
    const entry = monthMap.get(monthKey)!
    entry.revenue += lead.monto_cerrado || 0
    entry.deals += 1
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      revenue: data.revenue,
      deals: data.deals,
    }))
}

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth) {
      return NextResponse.json(
        { success: false, error: 'No autorizado' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || '30d'
    const agentIdFilter = searchParams.get('agent_id')

    const supabase = await clienteDe(auth)

    // Build leads query
    let leadsQuery = supabase
      .from('leads')
      .select('id, agent_id, stage, source, presupuesto_estimado, monto_cerrado, seguimientos_enviados, fecha_cierre, created_at')

    // Apply period filter
    const periodDate = getPeriodDate(period)
    if (periodDate) {
      leadsQuery = leadsQuery.gte('created_at', periodDate.toISOString())
    }

    // Apply agent filter — non-admin forced to only see their own leads
    if (!auth.isAdmin) {
      leadsQuery = leadsQuery.eq('agent_id', auth.agent.id)
    } else if (agentIdFilter) {
      leadsQuery = leadsQuery.eq('agent_id', agentIdFilter)
    }

    // Fetch leads and agents in parallel
    const [leadsResult, agentsResult] = await Promise.all([
      leadsQuery,
      supabase.from('agents').select('id, nombre'),
    ])

    if (leadsResult.error) {
      return NextResponse.json(
        { success: false, error: `Error consultando leads: ${leadsResult.error.message}` },
        { status: 500 }
      )
    }

    if (agentsResult.error) {
      return NextResponse.json(
        { success: false, error: `Error consultando agentes: ${agentsResult.error.message}` },
        { status: 500 }
      )
    }

    const leads: ReportLead[] = leadsResult.data || []
    const agents: Agent[] = agentsResult.data || []

    // Build agent name lookup
    const agentNameMap = new Map<string, string>()
    for (const agent of agents) {
      agentNameMap.set(agent.id, agent.nombre)
    }

    // Determine which agent IDs to report on
    const agentIdsInLeads = new Set(
      leads.filter((l) => l.agent_id).map((l) => l.agent_id as string)
    )

    // Build per-agent metrics
    const agentMetricsList: AgentMetrics[] = Array.from(agentIdsInLeads)
      .map((agentId) =>
        buildAgentMetrics(
          agentId,
          agentNameMap.get(agentId) || 'Desconocido',
          leads
        )
      )
      .sort((a, b) => b.closed_won_value - a.closed_won_value)

    // Build overall metrics
    const allActive = leads.filter((l) => isActiveLead(l.stage))
    const allClosedWon = leads.filter((l) => l.stage === 'cerrado_ganado')
    const allClosedLost = leads.filter((l) => l.stage === 'cerrado_perdido')
    const totalClosed = allClosedWon.length + allClosedLost.length

    const overallLeadsByStage: LeadsByStage = {}
    for (const lead of leads) {
      overallLeadsByStage[lead.stage] = (overallLeadsByStage[lead.stage] || 0) + 1
    }

    // Find best agent by conversion rate (min 1 closed deal to qualify)
    const qualifiedAgents = agentMetricsList.filter(
      (a) => a.closed_won_count + a.closed_lost_count > 0
    )
    const bestAgent = qualifiedAgents.length > 0
      ? qualifiedAgents.reduce((best, curr) =>
          curr.conversion_rate > best.conversion_rate ? curr : best
        )
      : null

    const overall = {
      total_leads: leads.length,
      active_leads: allActive.length,
      pipeline_value: allActive.reduce(
        (sum, l) => sum + (l.presupuesto_estimado || 0),
        0
      ),
      closed_won_count: allClosedWon.length,
      closed_won_value: allClosedWon.reduce(
        (sum, l) => sum + (l.monto_cerrado || 0),
        0
      ),
      closed_lost_count: allClosedLost.length,
      conversion_rate: totalClosed > 0
        ? Math.round((allClosedWon.length / totalClosed) * 10000) / 100
        : 0,
      follow_ups_done: leads.reduce(
        (sum, l) => sum + (l.seguimientos_enviados || 0),
        0
      ),
      leads_by_stage: overallLeadsByStage,
      total_agents: agentIdsInLeads.size,
      best_agent: bestAgent
        ? {
            agent_id: bestAgent.agent_id,
            agent_name: bestAgent.agent_name,
            conversion_rate: bestAgent.conversion_rate,
          }
        : null,
    }

    const revenueByMonth = buildRevenueByMonth(leads)

    // Build leads by source breakdown
    const sourceMap = new Map<string, { count: number; agents: Record<string, number> }>()
    for (const lead of leads) {
      const src = lead.source || 'otro'
      if (!sourceMap.has(src)) {
        sourceMap.set(src, { count: 0, agents: {} })
      }
      const entry = sourceMap.get(src)!
      entry.count++
      if (lead.agent_id) {
        entry.agents[lead.agent_id] = (entry.agents[lead.agent_id] || 0) + 1
      }
    }
    const leadsBySource = Array.from(sourceMap.entries())
      .sort(([, a], [, b]) => b.count - a.count)
      .map(([source, data]) => ({ source, count: data.count, agents: data.agents }))

    return NextResponse.json({
      success: true,
      report: {
        overall,
        agents: agentMetricsList,
        revenue_by_month: revenueByMonth,
        leads_by_source: leadsBySource,
      },
    })
  } catch (error) {
    console.error('Error generando reporte:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
