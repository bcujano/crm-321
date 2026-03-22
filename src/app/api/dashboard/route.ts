import { NextResponse } from 'next/server'
import { mockLeads } from '@/lib/mock-data'
import { STAGE_ORDER, LeadStage } from '@/types'

// GET /api/dashboard - Métricas del dashboard
export async function GET() {
  const leads = mockLeads
  const activeLeads = leads.filter((l) => !l.stage.startsWith('cerrado'))
  const closedWon = leads.filter((l) => l.stage === 'cerrado_ganado')
  const closedLost = leads.filter((l) => l.stage === 'cerrado_perdido')

  const pipelineValue = activeLeads.reduce(
    (s, l) => s + (l.presupuesto_estimado || 0),
    0
  )
  const closedValue = closedWon.reduce((s, l) => s + (l.monto_cerrado || 0), 0)

  const conversionRate =
    leads.length > 0 ? (closedWon.length / leads.length) * 100 : 0

  const stageBreakdown = STAGE_ORDER.reduce<Record<string, number>>((acc, stage) => {
    acc[stage] = leads.filter((l) => l.stage === stage).length
    return acc
  }, {})

  const sourceBreakdown = activeLeads.reduce<Record<string, number>>((acc, l) => {
    acc[l.source] = (acc[l.source] || 0) + 1
    return acc
  }, {})

  const now = new Date()
  const pendingFollowUps = activeLeads.filter(
    (l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) <= now
  ).length

  const hotLeads = activeLeads.filter((l) => l.temperature === 'caliente').length

  return NextResponse.json({
    success: true,
    metrics: {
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
    },
  })
}
