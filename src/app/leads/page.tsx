'use client'

import { useState, useEffect } from 'react'
import { Lead, STAGE_CONFIG, SOURCE_LABELS, SERVICE_LABELS } from '@/types'
import { Search, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { fetchLeads } from '@/lib/api'

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState<string>('all')
  const [tempFilter, setTempFilter] = useState<string>('all')

  useEffect(() => {
    fetchLeads().then((data) => {
      setLeads(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const filtered = leads.filter((l) => {
    const matchSearch =
      !search ||
      l.nombre.toLowerCase().includes(search.toLowerCase()) ||
      l.telefono?.includes(search) ||
      l.servicio_detalle?.toLowerCase().includes(search.toLowerCase())
    const matchStage = stageFilter === 'all' || l.stage === stageFilter
    const matchTemp = tempFilter === 'all' || l.temperature === tempFilter
    return matchSearch && matchStage && matchTemp
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="text-sm text-text-muted mt-1">{leads.length} total</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border">
        <div className="p-4 border-b border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Buscar por nombre, teléfono o servicio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="all">Todas las etapas</option>
            {Object.entries(STAGE_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <select
            value={tempFilter}
            onChange={(e) => setTempFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="all">Temperatura</option>
            <option value="caliente">Caliente</option>
            <option value="tibio">Tibio</option>
            <option value="frio">Frío</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-text-muted border-b border-border">
                <th className="text-left px-4 py-3 font-medium">Nombre</th>
                <th className="text-left px-4 py-3 font-medium">Servicio</th>
                <th className="text-left px-4 py-3 font-medium">Etapa</th>
                <th className="text-left px-4 py-3 font-medium">Temp.</th>
                <th className="text-right px-4 py-3 font-medium">Presupuesto</th>
                <th className="text-left px-4 py-3 font-medium">Origen</th>
                <th className="text-left px-4 py-3 font-medium">Último contacto</th>
                <th className="text-center px-4 py-3 font-medium">Seg.</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => {
                const stageConf = STAGE_CONFIG[lead.stage]
                return (
                  <tr key={lead.id} className="border-b border-border last:border-0 hover:bg-surface-alt transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/leads/${lead.id}`} className="text-sm font-medium hover:text-accent">
                        {lead.nombre}
                      </Link>
                      {lead.telefono && (
                        <p className="text-xs text-text-muted">{lead.telefono}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm">{lead.servicio_detalle || SERVICE_LABELS[lead.service_type]}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="text-xs font-medium px-2 py-1 rounded-full"
                        style={{ backgroundColor: stageConf.bgColor, color: stageConf.color }}
                      >
                        {stageConf.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${
                        lead.temperature === 'caliente' ? 'text-red-500' :
                        lead.temperature === 'tibio' ? 'text-amber-500' : 'text-blue-500'
                      }`}>
                        {lead.temperature === 'caliente' ? 'Cal.' : lead.temperature === 'tibio' ? 'Tib.' : 'Frío'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-medium">
                        {lead.presupuesto_estimado ? `$${Number(lead.presupuesto_estimado).toLocaleString()}` : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">
                        {SOURCE_LABELS[lead.source]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">
                        {lead.ultimo_contacto
                          ? formatDistanceToNow(new Date(lead.ultimo_contacto), { locale: es, addSuffix: true })
                          : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs bg-surface-alt px-2 py-1 rounded">
                        {lead.seguimientos_enviados}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-text-muted text-sm">
            No se encontraron leads
          </div>
        )}
      </div>
    </div>
  )
}
