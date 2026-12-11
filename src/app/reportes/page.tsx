'use client'

import { useState, useEffect, useMemo } from 'react'
import { Loader2, Users, DollarSign, TrendingUp, Target, BarChart3, Award, Download, ChevronUp, ChevronDown } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'
import { Lecturas } from '@/components/Lecturas'
import { lecturaReportes } from '@/lib/lecturas'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AgentReport {
  id: string
  nombre: string
  leads: number
  activos: number
  pipeline: number
  cerrados: number
  revenue: number
  conversion: number
  seguimientos: number
}

interface MonthRevenue {
  month: string
  revenue: number
}

interface SourceBreakdown {
  source: string
  count: number
  agents: Record<string, number>
}

interface Report {
  totals: {
    leads: number
    pipeline: number
    revenue: number
    conversion: number
    seguimientos: number
  }
  agents: AgentReport[]
  revenueByMonth: MonthRevenue[]
  leadsBySource: SourceBreakdown[]
}

// ---------------------------------------------------------------------------
// Data Fetching
// ---------------------------------------------------------------------------

const fetchReport = async (period: string): Promise<Report> => {
  const authHeaders = await getAuthHeaders()
  const res = await fetch(`/api/reports?period=${period}`, { headers: authHeaders })
  if (!res.ok) throw new Error('Failed')
  const { report } = await res.json()

  // Map API response to page format
  const agents: AgentReport[] = (report.agents || []).map((a: Record<string, unknown>) => ({
    id: a.agent_id as string,
    nombre: a.agent_name as string,
    leads: a.total_leads as number,
    activos: a.active_leads as number,
    pipeline: a.pipeline_value as number,
    cerrados: a.closed_won_count as number,
    revenue: a.closed_won_value as number,
    conversion: a.conversion_rate as number,
    seguimientos: a.follow_ups_done as number,
  }))

  const overall = report.overall || {}
  return {
    totals: {
      leads: overall.total_leads || 0,
      pipeline: overall.pipeline_value || 0,
      revenue: overall.closed_won_value || 0,
      conversion: overall.conversion_rate || 0,
      seguimientos: overall.follow_ups_done || 0,
    },
    agents,
    revenueByMonth: (report.revenue_by_month || []).map((m: Record<string, unknown>) => ({
      month: m.month as string,
      revenue: m.revenue as number,
    })),
    leadsBySource: report.leads_by_source || [],
  }
}

// ---------------------------------------------------------------------------
// MetricCard (matches dashboard design)
// ---------------------------------------------------------------------------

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
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="eyebrow">{label}</p>
          <p className="text-[1.75rem] font-semibold tracking-tight mt-1.5 tabular-nums">{value}</p>
          {subtitle && <p className="text-xs text-text-muted mt-1">{subtitle}</p>}
        </div>
        <div className="p-2 rounded-full shrink-0" style={{ backgroundColor: color + '15' }}>
          <Icon size={16} style={{ color }} />
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Period Filter Tabs
// ---------------------------------------------------------------------------

const PERIODS = [
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: '90d', label: '90 dias' },
  { key: 'all', label: 'Todo' },
] as const

function PeriodTabs({
  active,
  onChange,
}: {
  active: string
  onChange: (period: string) => void
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-border bg-white p-0.5">
      {PERIODS.map(({ key, label }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`px-3.5 py-1.5 text-xs rounded-full font-medium transition-colors ${
            active === key
              ? 'bg-primary text-white shadow-sm'
              : 'text-text-muted hover:text-text'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sortable Column Header
// ---------------------------------------------------------------------------

type SortKey = keyof AgentReport

function SortHeader({
  label,
  sortKey,
  currentSort,
  currentDir,
  onSort,
  align = 'right',
}: {
  label: string
  sortKey: SortKey
  currentSort: SortKey
  currentDir: 'asc' | 'desc'
  onSort: (key: SortKey) => void
  align?: 'left' | 'right'
}) {
  const isActive = currentSort === sortKey
  return (
    <th
      onClick={() => onSort(sortKey)}
      className={`px-4 py-3 text-xs font-medium text-text-muted uppercase tracking-wider cursor-pointer select-none hover:text-accent transition-colors ${
        align === 'left' ? 'text-left' : 'text-right'
      }`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {isActive ? (
          currentDir === 'asc' ? (
            <ChevronUp size={14} className="text-accent" />
          ) : (
            <ChevronDown size={14} className="text-accent" />
          )
        ) : (
          <ChevronDown size={14} className="opacity-0 group-hover:opacity-30" />
        )}
      </span>
    </th>
  )
}

// ---------------------------------------------------------------------------
// Conversion Badge
// ---------------------------------------------------------------------------

function ConversionBadge({ value }: { value: number }) {
  let bg: string
  let text: string
  if (value > 5) {
    bg = 'bg-green-100'
    text = 'text-green-700'
  } else if (value >= 2) {
    bg = 'bg-amber-100'
    text = 'text-amber-700'
  } else {
    bg = 'bg-red-100'
    text = 'text-red-700'
  }
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${bg} ${text}`}>
      {value.toFixed(1)}%
    </span>
  )
}

// ---------------------------------------------------------------------------
// Revenue by Month Chart (CSS bars)
// ---------------------------------------------------------------------------

function RevenueChart({ data }: { data: MonthRevenue[] }) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1)

  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <div className="flex items-center gap-2 mb-5">
        <BarChart3 size={18} className="text-accent" />
        <h3 className="font-semibold">Revenue por Mes</h3>
      </div>
      <div className="space-y-3">
        {data.map((item) => {
          const pct = (item.revenue / maxRevenue) * 100
          return (
            <div key={item.month} className="flex items-center gap-3">
              <span className="text-xs text-text-muted w-16 flex-shrink-0">{item.month}</span>
              <div className="flex-1 bg-surface-alt rounded-full h-7 overflow-hidden">
                <div
                  className="h-full bg-accent/80 rounded-full flex items-center px-3 transition-all duration-500"
                  style={{ width: `${Math.max(pct, 4)}%` }}
                >
                  {pct > 20 && (
                    <span className="text-[11px] text-white font-medium whitespace-nowrap">
                      ${item.revenue.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              {pct <= 20 && (
                <span className="text-xs font-medium text-text-muted w-20 text-right">
                  ${item.revenue.toLocaleString()}
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Leads by Source Breakdown
// ---------------------------------------------------------------------------

const SOURCE_COLORS = [
  '#ff6a1a', '#f59e0b', '#22c55e', '#e94560', '#8b5cf6',
  '#06b6d4', '#ec4899', '#14b8a6', '#f97316', '#64748b',
]

function SourceBreakdownChart({ data, agents }: { data: SourceBreakdown[]; agents: AgentReport[] }) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1

  return (
    <div className="bg-white rounded-xl p-5 border border-border">
      <div className="flex items-center gap-2 mb-5">
        <Target size={18} className="text-accent" />
        <h3 className="font-semibold">Leads por Origen</h3>
      </div>

      {/* Visual pie-like horizontal breakdown */}
      <div className="flex h-4 rounded-full overflow-hidden mb-4">
        {data.map((item, i) => (
          <div
            key={item.source}
            className="transition-all duration-500"
            style={{
              width: `${(item.count / total) * 100}%`,
              backgroundColor: SOURCE_COLORS[i % SOURCE_COLORS.length],
            }}
            title={`${item.source}: ${item.count}`}
          />
        ))}
      </div>

      {/* Legend + Agent breakdown */}
      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={item.source}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: SOURCE_COLORS[i % SOURCE_COLORS.length] }}
                />
                <span className="text-sm font-medium">{item.source}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-muted">
                  {((item.count / total) * 100).toFixed(0)}%
                </span>
                <span className="text-sm font-medium w-8 text-right">{item.count}</span>
              </div>
            </div>
            {/* Per-agent sub-bars */}
            {Object.keys(item.agents).length > 0 && (
              <div className="ml-5 space-y-1">
                {Object.entries(item.agents)
                  .sort(([, a], [, b]) => b - a)
                  .map(([agentId, count]) => {
                    const agentName = agents.find((a) => a.id === agentId)?.nombre || agentId
                    return (
                      <div key={agentId} className="flex items-center gap-2 text-xs text-text-muted">
                        <span className="w-20 truncate">{agentName}</span>
                        <div className="flex-1 bg-surface-alt rounded-full h-1.5">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(count / item.count) * 100}%`,
                              backgroundColor: SOURCE_COLORS[i % SOURCE_COLORS.length],
                              opacity: 0.6,
                            }}
                          />
                        </div>
                        <span className="w-4 text-right">{count}</span>
                      </div>
                    )
                  })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// CSV Export
// ---------------------------------------------------------------------------

function exportAgentsCSV(agents: AgentReport[]) {
  const headers = ['Agente', 'Leads', 'Activos', 'Pipeline', 'Cerrados', 'Revenue', 'Conversion %', 'Seguimientos']
  const rows = agents.map((a) => [
    a.nombre,
    a.leads,
    a.activos,
    a.pipeline,
    a.cerrados,
    a.revenue,
    a.conversion.toFixed(1),
    a.seguimientos,
  ])

  const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `reporte-agentes-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function ReportesPage() {
  const [period, setPeriod] = useState('30d')
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Sort state
  const [sortKey, setSortKey] = useState<SortKey>('revenue')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchReport(period)
      .then((data) => {
        if (!cancelled) {
          setReport(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Error cargando reporte')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [period])

  // Sorting logic
  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const sortedAgents = useMemo(() => {
    if (!report) return []
    const agents = [...report.agents]
    agents.sort((a, b) => {
      const aVal = a[sortKey]
      const bVal = b[sortKey]
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }
      const aNum = Number(aVal) || 0
      const bNum = Number(bVal) || 0
      return sortDir === 'asc' ? aNum - bNum : bNum - aNum
    })
    return agents
  }, [report, sortKey, sortDir])

  // Best performer by revenue
  const bestPerformerId = useMemo(() => {
    if (!report || report.agents.length === 0) return null
    return report.agents.reduce((best, a) => (a.revenue > best.revenue ? a : best), report.agents[0]).id
  }, [report])

  // ---------- Loading state ----------
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  // ---------- Error state ----------
  if (error || !report) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <p className="text-sm text-red-600">{error || 'Sin datos'}</p>
        <button
          onClick={() => setPeriod((p) => p)}
          className="px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
        >
          Reintentar
        </button>
      </div>
    )
  }

  const { totals, revenueByMonth, leadsBySource } = report

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-1.5"><BarChart3 size={13} className="text-accent" /> Análisis</p>
          <h1 className="font-display text-3xl sm:text-[2.1rem] leading-tight">Reportes</h1>
          <p className="text-sm text-text-muted mt-1.5">
            Rendimiento del equipo comercial
          </p>
        </div>
        <PeriodTabs active={period} onChange={setPeriod} />
      </div>

      {/* Overall Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <MetricCard
          label="Total Leads"
          value={totals.leads.toLocaleString()}
          icon={Users}
          color="#ff6a1a"
        />
        <MetricCard
          label="Pipeline Value"
          value={`$${totals.pipeline.toLocaleString()}`}
          icon={DollarSign}
          color="#f59e0b"
        />
        <MetricCard
          label="Revenue (Cerrado)"
          value={`$${totals.revenue.toLocaleString()}`}
          icon={TrendingUp}
          color="#22c55e"
        />
        <MetricCard
          label="Conversion"
          value={`${totals.conversion.toFixed(1)}%`}
          subtitle={totals.conversion > 3 ? 'Sobre meta' : 'Meta: 3%'}
          icon={Target}
          color="#e94560"
        />
        <MetricCard
          label="Seguimientos"
          value={totals.seguimientos.toLocaleString()}
          icon={Award}
          color="#8b5cf6"
        />
      </div>

      {/* R1: el informe muestra los numeros; la lectura dice que decision sale de ellos. */}
      <Lecturas
        items={lecturaReportes(report, PERIODS.find((p) => p.key === period)?.label || period)}
        titulo="¿Qué decisión sale de este informe?"
      />

      {/* Agent Performance Table */}
      <div className="bg-white rounded-xl border border-border mb-6">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-semibold flex items-center gap-2">
            <Users size={18} className="text-accent" />
            Rendimiento por Agente
          </h3>
          <button
            onClick={() => exportAgentsCSV(sortedAgents)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-surface-alt text-text-muted rounded-lg hover:bg-accent hover:text-white transition-colors"
          >
            <Download size={14} />
            Descargar CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="border-b border-border">
              <tr>
                <SortHeader
                  label="Agente"
                  sortKey="nombre"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                  align="left"
                />
                <SortHeader
                  label="Leads"
                  sortKey="leads"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Activos"
                  sortKey="activos"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Pipeline"
                  sortKey="pipeline"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Cerrados"
                  sortKey="cerrados"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Revenue"
                  sortKey="revenue"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Conversion"
                  sortKey="conversion"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Seguimientos"
                  sortKey="seguimientos"
                  currentSort={sortKey}
                  currentDir={sortDir}
                  onSort={handleSort}
                />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedAgents.map((agent) => {
                const isBest = agent.id === bestPerformerId
                return (
                  <tr
                    key={agent.id}
                    className={`transition-colors hover:bg-surface-alt ${
                      isBest ? 'bg-amber-50/50' : ''
                    }`}
                  >
                    <td className="px-4 py-3 text-sm font-medium text-left">
                      <div className="flex items-center gap-2">
                        {isBest && (
                          <Award size={14} className="text-amber-500 flex-shrink-0" />
                        )}
                        {agent.nombre}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-right">{agent.leads}</td>
                    <td className="px-4 py-3 text-sm text-right">{agent.activos}</td>
                    <td className="px-4 py-3 text-sm text-right font-medium">
                      ${agent.pipeline.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm text-right">
                      <span className="inline-flex items-center gap-1">
                        {agent.cerrados}
                        {agent.cerrados > 0 && (
                          <span className="text-green-500 text-xs">&#10003;</span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-semibold text-green-700">
                      ${agent.revenue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm text-right">
                      <ConversionBadge value={agent.conversion} />
                    </td>
                    <td className="px-4 py-3 text-sm text-right">{agent.seguimientos}</td>
                  </tr>
                )
              })}
              {sortedAgents.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-sm text-text-muted text-center">
                    Sin datos de agentes para este periodo
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Revenue by Month */}
        <RevenueChart data={revenueByMonth} />

        {/* Leads by Source */}
        <SourceBreakdownChart data={leadsBySource} agents={report.agents} />
      </div>
    </div>
  )
}
