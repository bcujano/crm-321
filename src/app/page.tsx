'use client'

import { ventanaAbierta } from '@/lib/ventana-envio'
import { useVivo } from '@/lib/useVivo'
import { useState, useEffect, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
import { useAuth } from '@/lib/auth-context'
import { Kpi, PageHeader, Pills, saludo } from '@/components/ui'
import { lecturaDeHoy } from '@/lib/hoy-lectura'
import { ComposicionCartera } from '@/components/ComposicionCartera'
import { Lecturas } from '@/components/Lecturas'
import { SeguimientoHoy } from '@/components/seguimientos/ResumenSeguimiento'
import CierreTarjeta from '@/components/seguimientos/CierreTarjeta'
import TableroDecisiones from '@/components/direccion/TableroDecisiones'
import { fetchNoticias, fetchPanel } from '@/lib/api'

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
    <Kpi label={label} value={value} hint={subtitle}
      icon={<div className="p-2 rounded-full" style={{ backgroundColor: color + '15' }}><Icon size={16} style={{ color }} /></div>} />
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
  // Vencido de verdad = dentro del horario de envío y con más de 20 min de atraso (de noche o recién vencido es normal; el detalle está en Seguimientos → Control).
  const overdueFollowUps = ventanaAbierta(now) ? activeLeads.filter(
    (l) => l.proximo_seguimiento && now.getTime() - new Date(l.proximo_seguimiento).getTime() > 20 * 60000
  ) : []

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

// Leads nuevos por semana (estilo de la referencia: línea fina con área suave).
const RANGOS_TENDENCIA = [
  { id: '12', label: '3M' }, { id: '26', label: '6M' }, { id: '52', label: '1A' },
] as const
function LeadsTrend({ leads }: { leads: Lead[] }) {
  const [semanas, setSemanas] = useState<'12' | '26' | '52'>('12')
  const datos = useMemo(() => {
    const n = Number(semanas)
    const hoy = new Date()
    const inicio = new Date(hoy.getTime() - n * 7 * 86400000)
    const cubetas = Array.from({ length: n }, (_, i) => {
      const d = new Date(inicio.getTime() + (i + 1) * 7 * 86400000)
      return { semana: d.toLocaleDateString('es-EC', { day: 'numeric', month: 'short' }), nuevos: 0, ganados: 0 }
    })
    for (const l of leads) {
      const i = Math.floor((new Date(l.created_at).getTime() - inicio.getTime()) / (7 * 86400000))
      if (i >= 0 && i < n) cubetas[i].nuevos++
      if (l.stage === 'cerrado_ganado' && l.fecha_cierre) {
        const j = Math.floor((new Date(l.fecha_cierre).getTime() - inicio.getTime()) / (7 * 86400000))
        if (j >= 0 && j < n) cubetas[j].ganados++
      }
    }
    return cubetas
  }, [leads, semanas])
  const total = datos.reduce((t, d) => t + d.nuevos, 0)
  const mitad = Math.floor(datos.length / 2)
  const antes = datos.slice(0, mitad).reduce((t, d) => t + d.nuevos, 0)
  const despues = datos.slice(mitad).reduce((t, d) => t + d.nuevos, 0)
  const cambio = antes ? ((despues - antes) / antes) * 100 : null

  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <p className="eyebrow">Leads nuevos</p>
          <p className="text-[1.75rem] font-semibold tracking-tight mt-1 tabular-nums">{total}</p>
          {cambio !== null && (
            <p className="text-xs text-text-muted mt-0.5">
              <span className={cambio >= 0 ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
                {cambio >= 0 ? '▲' : '▼'} {Math.abs(cambio).toFixed(0)}%
              </span> frente a la primera mitad del periodo
            </p>
          )}
        </div>
        <Pills items={RANGOS_TENDENCIA as any} value={semanas} onChange={setSemanas} />
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={datos} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="gradLeads" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="semana" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--color-border)', fontSize: 12 }}
              formatter={(v: any, n: any) => [v, n === 'nuevos' ? 'Leads nuevos' : 'Cierres']} labelFormatter={(l) => `Semana al ${l}`} />
            <Area type="monotone" dataKey="nuevos" stroke="var(--color-accent)" strokeWidth={2} fill="url(#gradLeads)" />
            <Area type="monotone" dataKey="ganados" stroke="var(--color-cerrado-ganado)" strokeWidth={1.5} fill="none" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { agent, isAdmin } = useAuth()
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  // El estado del resto de la empresa (operación, marketing, IA, salud) vive en /api/panel, que es
  // solo del superadmin. Si no llega, Hoy sigue funcionando con lo de ventas: no se rompe la pantalla.
  const [panel, setPanel] = useState<any>(null)
  const [noticias, setNoticias] = useState<any[]>([])

  useEffect(() => {
    fetchLeads().then((data) => {
      setLeads(data)
      setLoading(false)
    }).catch(() => setLoading(false))
    fetchPanel().then(setPanel).catch(() => {})
    fetchNoticias().then((d) => setNoticias(d.noticias || [])).catch(() => {})
  }, [])

  // En vivo: Hoy se refresca solo.
  useVivo(() => { fetchLeads().then(setLeads); fetchPanel().then(setPanel).catch(() => {}) }, 90000)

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
  const lecturas = lecturaDeHoy(leads, panel)

  return (
    <div>
      {/* Decisiones de dirección arriba de todo (Byron, 2026-11-23: «en mi sistema debe estar en Hoy»); solo administradores */}
      {isAdmin && <TableroDecisiones modo="hoy" />}
      <PageHeader
        eyebrow={`HOY · ${new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil' })}`}
        title={saludo(agent?.nombre)}
        subtitle={<>Tienes <b className="text-text">{activeLeads.length} leads activos</b> ({hotCount} calientes) y{' '}
          <b className="text-text">{activeLeads.filter((l) => l.proximo_seguimiento && new Date(l.proximo_seguimiento) <= new Date()).length} seguimientos</b> para hoy.</>}
        actions={<Link href="/pipeline" className="flex items-center gap-2 rounded-full bg-primary text-white px-4 py-2 text-sm font-medium hover:opacity-90">
          Ver pipeline <ArrowRight size={15} /></Link>}
      />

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

      <CierreTarjeta />
      <SeguimientoHoy />

      {/* El mismo bloque que el resto del CRM: components/Lecturas.tsx (regla R1). */}
      <Lecturas items={lecturas} titulo="¿Qué decisiones tomo hoy?" />
      <ComposicionCartera leads={leads} />

      {panel?.incidencias?.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5 mb-4">
          <p className="eyebrow mb-3">Lo que necesita tu atención</p>
          <div className="grid md:grid-cols-2 gap-3">
            {panel.incidencias.slice(0, 6).map((i: any, k: number) => (
              <div key={k} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`h-1.5 w-1.5 rounded-full ${i.nivel === 'alta' ? 'bg-red-500' : 'bg-amber-500'}`} />
                  <span className="text-sm font-medium">{i.texto}</span>
                  {i.clase && <span className={`text-[10px] font-semibold rounded px-1.5 py-0.5 ${
                    i.clase === 'falla' ? 'bg-red-50 text-red-700' : 'bg-surface-alt text-text-muted'}`}>
                    {i.clase === 'falla' ? 'Falla' : 'Decisión'}</span>}
                </div>
                {i.solucion && <p className="text-xs text-text-muted mt-1">{i.solucion}</p>}
                {i.enlace && <Link href={i.enlace} className="text-xs text-accent hover:underline mt-1 inline-block">Ir a resolverlo →</Link>}
              </div>
            ))}
          </div>
        </div>
      )}

      <UrgentAlerts leads={leads} />

      <div className="mt-4"><LeadsTrend leads={leads} /></div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="lg:col-span-2 space-y-4">
          <StageBar leads={leads} />
          <SourceBreakdown leads={leads} />
        </div>
        <TodayActions leads={leads} />
      </div>

      {noticias.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5 mt-4">
          <div className="flex items-center justify-between mb-1">
            <p className="eyebrow">Noticias del sector</p>
            <Link href="/noticias" className="text-xs text-accent hover:underline">Ver todas</Link>
          </div>
          <p className="text-xs text-text-muted mb-3">
            Lo que puede mover tu mercado esta semana: tasas, crédito, remesas y obra pública.
            Sirve para tener un tema de conversación con un cliente y para anticipar la demanda.
          </p>
          <div className="space-y-2">
            {noticias.slice(0, 4).map((n: any) => (
              <a key={n.id || n.url} href={n.url} target="_blank" rel="noreferrer"
                className="block rounded-lg border border-border p-3 hover:border-accent">
                <p className="text-sm font-medium">{n.titulo}</p>
                <p className="text-[11px] text-text-muted mt-0.5">
                  {n.categoria}{n.fecha ? ` · ${new Date(n.fecha).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })}` : ''}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
