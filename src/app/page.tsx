'use client'

import { useState, useEffect } from 'react'
import { STAGE_CONFIG, STAGE_ORDER, Lead, SOURCE_LABELS } from '@/types'
import {
  Users,
  DollarSign,
  TrendingUp,
  Phone,
  ArrowRight,
  Target,
  Loader2,
  AlertTriangle,
  Flame,
  Clock,
  UserX,
  Snowflake,
} from 'lucide-react'
import Link from 'next/link'
import { fetchLeads } from '@/lib/api'

function MetricCard({
  label,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  label: string
  value: string
  subtitle?: string
  icon: React.ElementType
  color: string
}) {
  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-text-muted">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-text-muted mt-1">{subtitle}</p>}
        </div>
        <div className="p-2 rounded-lg" style={{ backgroundColor: color + '15' }}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
    </div>
  )
}

function StageBar({ leads }: { leads: Lead[] }) {
  const activeStages = STAGE_ORDER.filter((s) => !s.startsWith('cerrado'))
  const total = leads.filter((l) => !l.stage.startsWith('cerrado')).length || 1

  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <h3 className="font-semibold mb-4">Embudo de Ventas</h3>
      <div className="space-y-3">
        {activeStages.map((stage) => {
          const count = leads.filter((l) => l.stage === stage).length
          const pct = Math.round((count / total) * 100)
          const config = STAGE_CONFIG[stage]
          return (
            <div key={stage} className="flex items-center gap-3">
              <span className="text-xs w-24 text-text-muted truncate">{config.label}</span>
              <div className="flex-1 bg-surface-alt rounded-full h-6 overflow-hidden">
                <div
                  className="h-full rounded-full flex items-center px-2 transition-all duration-500"
                  style={{
                    width: `${Math.max(pct, 8)}%`,
                    backgroundColor: config.color,
                  }}
                >
                  <span className="text-[10px] text-white font-medium">{count}</span>
                </div>
              </div>
              <span className="text-xs text-text-muted w-10 text-right">{pct}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function UrgentAlerts({ leads }: { leads: Lead[] }) {
  const now = new Date()
  const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000)
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const activeLeads = leads.filter((l) => !l.stage.startsWith('cerrado'))

  // Hot leads without contact in >48h
  const hotNoContact = activeLeads.filter(
    (l) =>
      l.temperature === 'caliente' &&
      (!l.ultimo_contacto || new Date(l.ultimo_contacto) < twoDaysAgo)
  )

  // Overdue follow-ups
  const overdueFollowUps = activeLeads.filter(
    (l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) < now
  )

  // Leads without agent
  const unassigned = activeLeads.filter((l) => !l.agent_id)

  // Going cold: in early stages >7 days without sequence or contact
  const goingCold = activeLeads.filter(
    (l) =>
      ['contactado', 'calificado'].includes(l.stage) &&
      !l.secuencia_activa &&
      (!l.ultimo_contacto || new Date(l.ultimo_contacto) < sevenDaysAgo)
  )

  const totalAlerts = hotNoContact.length + overdueFollowUps.length + unassigned.length + goingCold.length

  if (totalAlerts === 0) return null

  const alerts: { icon: React.ElementType; color: string; bgColor: string; label: string; count: number; leads: Lead[] }[] = []

  if (hotNoContact.length > 0) {
    alerts.push({ icon: Flame, color: '#ef4444', bgColor: '#fef2f2', label: 'Calientes sin contacto (+48h)', count: hotNoContact.length, leads: hotNoContact })
  }
  if (overdueFollowUps.length > 0) {
    alerts.push({ icon: Clock, color: '#f59e0b', bgColor: '#fffbeb', label: 'Seguimientos vencidos', count: overdueFollowUps.length, leads: overdueFollowUps })
  }
  if (unassigned.length > 0) {
    alerts.push({ icon: UserX, color: '#8b5cf6', bgColor: '#f5f3ff', label: 'Sin agente asignado', count: unassigned.length, leads: unassigned })
  }
  if (goingCold.length > 0) {
    alerts.push({ icon: Snowflake, color: '#0ea5e9', bgColor: '#f0f9ff', label: 'Enfriandose (sin secuencia +7d)', count: goingCold.length, leads: goingCold })
  }

  return (
    <div className="bg-red-50 rounded-xl p-5 border border-red-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2 text-red-700">
          <AlertTriangle size={18} />
          Requiere Atencion ({totalAlerts})
        </h3>
      </div>
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div key={alert.label}>
            <div className="flex items-center gap-2 mb-1.5">
              <alert.icon size={14} style={{ color: alert.color }} />
              <span className="text-sm font-medium" style={{ color: alert.color }}>
                {alert.label}: {alert.count}
              </span>
            </div>
            <div className="space-y-1 ml-5">
              {alert.leads.slice(0, 3).map((lead) => (
                <Link
                  key={lead.id}
                  href={`/leads/${lead.id}`}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/60 transition-colors"
                >
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: alert.color }} />
                  <span className="text-xs font-medium truncate flex-1">{lead.nombre}</span>
                  <span className="text-[10px] text-text-muted">
                    {STAGE_CONFIG[lead.stage]?.label}
                  </span>
                </Link>
              ))}
              {alert.leads.length > 3 && (
                <p className="text-[10px] text-text-muted ml-3">
                  +{alert.leads.length - 3} mas...
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function TodayActions({ leads }: { leads: Lead[] }) {
  const now = new Date()
  const pendingFollowUps = leads
    .filter(
      (l) =>
        l.proximo_seguimiento &&
        new Date(l.proximo_seguimiento) <= now &&
        !l.stage.startsWith('cerrado')
    )
    .sort((a, b) => {
      const aDate = a.proximo_seguimiento ? new Date(a.proximo_seguimiento).getTime() : 0
      const bDate = b.proximo_seguimiento ? new Date(b.proximo_seguimiento).getTime() : 0
      return aDate - bDate
    })

  const hotLeads = leads.filter(
    (l) => l.temperature === 'caliente' && !l.stage.startsWith('cerrado')
  )

  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Target size={18} className="text-accent" />
          Acciones de Hoy
        </h3>
        <span className="text-xs text-accent font-medium">
          {pendingFollowUps.length} pendientes
        </span>
      </div>

      {pendingFollowUps.length === 0 && hotLeads.length === 0 ? (
        <p className="text-sm text-text-muted py-4 text-center">
          No hay acciones pendientes
        </p>
      ) : (
        <div className="space-y-2">
          {pendingFollowUps.slice(0, 5).map((lead) => (
            <Link
              key={lead.id}
              href={`/leads/${lead.id}`}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-alt transition-colors"
            >
              <div className="w-2 h-2 rounded-full bg-accent" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{lead.nombre}</p>
                <p className="text-xs text-text-muted truncate">
                  {lead.servicio_detalle} · {STAGE_CONFIG[lead.stage].label}
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs text-accent">
                <Phone size={12} />
                Contactar
              </div>
            </Link>
          ))}

          {hotLeads.filter((l) => !pendingFollowUps.includes(l)).slice(0, 3).map((lead) => (
            <Link
              key={lead.id}
              href={`/leads/${lead.id}`}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface-alt transition-colors"
            >
              <div className="w-2 h-2 rounded-full bg-orange-500" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{lead.nombre}</p>
                <p className="text-xs text-text-muted truncate">
                  Caliente · ${Number(lead.presupuesto_estimado || 0).toLocaleString()}
                </p>
              </div>
              <ArrowRight size={14} className="text-text-muted" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function SourceBreakdown({ leads }: { leads: Lead[] }) {
  const activeLeads = leads.filter((l) => !l.stage.startsWith('cerrado'))
  const sources = Object.entries(
    activeLeads.reduce<Record<string, number>>((acc, l) => {
      acc[l.source] = (acc[l.source] || 0) + 1
      return acc
    }, {})
  ).sort(([, a], [, b]) => b - a)

  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <h3 className="font-semibold mb-4">Leads por Origen</h3>
      <div className="space-y-2">
        {sources.map(([source, count]) => (
          <div key={source} className="flex items-center justify-between">
            <span className="text-sm text-text-muted">
              {SOURCE_LABELS[source as keyof typeof SOURCE_LABELS] || source}
            </span>
            <div className="flex items-center gap-2">
              <div className="w-20 bg-surface-alt rounded-full h-2">
                <div
                  className="h-full bg-accent rounded-full"
                  style={{ width: `${(count / activeLeads.length) * 100}%` }}
                />
              </div>
              <span className="text-sm font-medium w-6 text-right">{count}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLeads().then((data) => {
      setLeads(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  const activeLeads = leads.filter((l) => !l.stage.startsWith('cerrado'))
  const pipelineValue = activeLeads.reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)
  const closedWon = leads.filter((l) => l.stage === 'cerrado_ganado')
  const closedValue = closedWon.reduce((s, l) => s + (Number(l.monto_cerrado) || 0), 0)
  const conversionRate =
    leads.length > 0 ? ((closedWon.length / leads.length) * 100).toFixed(1) : '0'
  const hotCount = activeLeads.filter((l) => l.temperature === 'caliente').length

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-text-muted mt-1">
          Resumen de tu pipeline comercial — {new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard
          label="Leads Activos"
          value={activeLeads.length.toString()}
          subtitle={`${hotCount} calientes`}
          icon={Users}
          color="#6366f1"
        />
        <MetricCard
          label="Pipeline"
          value={`$${pipelineValue.toLocaleString()}`}
          subtitle={`${activeLeads.filter((l) => l.presupuesto_estimado).length} con presupuesto`}
          icon={DollarSign}
          color="#f59e0b"
        />
        <MetricCard
          label="Cerrados"
          value={`$${closedValue.toLocaleString()}`}
          subtitle={`${closedWon.length} proyectos`}
          icon={TrendingUp}
          color="#22c55e"
        />
        <MetricCard
          label="Conversión"
          value={`${conversionRate}%`}
          subtitle="Meta: 3%"
          icon={Target}
          color="#e94560"
        />
      </div>

      <UrgentAlerts leads={leads} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="lg:col-span-2 space-y-4">
          <StageBar leads={leads} />
          <SourceBreakdown leads={leads} />
        </div>
        <TodayActions leads={leads} />
      </div>
    </div>
  )
}
