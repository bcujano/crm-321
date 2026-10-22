'use client'

import { useVivo } from '@/lib/useVivo'
import { useState, useEffect, useRef } from 'react'
import { Lead, LeadStage, STAGE_CONFIG, STAGE_ORDER } from '@/types'
import { LeadCard } from '@/components/LeadCard'
import { Plus, Search, Loader2 } from 'lucide-react'
import { NewLeadModal } from '@/components/NewLeadModal'
import { fetchLeads, patchLead, createNewLead } from '@/lib/api'
import { Lecturas } from '@/components/Lecturas'
import { lecturaPipeline } from '@/lib/lecturas'

/** $1.273.790 no cabe en una columna de 170 px. Se abrevia y el exacto queda en el title. */
function montoCorto(n: number) {
  if (!n) return '$0'
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 2).replace('.', ',') + ' M'
  if (n >= 1_000) return '$' + Math.round(n / 1_000).toLocaleString('es-EC') + ' k'
  return '$' + Math.round(n).toLocaleString('es-EC')
}

function PipelineColumn({
  stage,
  leads,
  onDrop,
}: {
  stage: LeadStage
  leads: Lead[]
  onDrop: (leadId: string, newStage: LeadStage) => void
}) {
  const config = STAGE_CONFIG[stage]
  const totalValue = leads.reduce((sum, l) => sum + (Number(l.presupuesto_estimado) || 0), 0)

  return (
    <div
      className="pipeline-column flex flex-col shrink-0 w-[164px] sm:w-auto sm:flex-1 sm:min-w-[164px] bg-surface-alt rounded-xl px-0.5 py-2"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const leadId = e.dataTransfer.getData('leadId')
        if (leadId) onDrop(leadId, stage)
      }}
    >
      {/* Cabecera de la columna. El monto va abreviado ($1,27 M) con el valor exacto en el título
          emergente: en una columna de 170 px, «$1.273.790» no cabe y empujaba el resto de la tarjeta.
          El número de leads se muestra UNA vez, en la píldora de color; antes salía dos veces. */}
      <div className="bg-white rounded-lg p-2.5 mb-1.5 border border-border">
        <div className="flex items-center gap-1.5 mb-1.5">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: config.color }} />
          <h3 className="font-medium text-[11px] text-text-muted truncate flex-1 min-w-0" title={config.label}>
            {config.label}
          </h3>
          <span
            className="px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none shrink-0"
            style={{ backgroundColor: config.color + '15', color: config.color }}
            title={`${leads.length} lead${leads.length !== 1 ? 's' : ''} en esta etapa`}
          >
            {leads.length}
          </span>
        </div>
        <p
          className="text-lg font-bold tabular-nums truncate leading-tight"
          title={`$${totalValue.toLocaleString('es-EC')} en esta etapa`}
        >
          {montoCorto(totalValue)}
        </p>
      </div>

      <div className="space-y-1.5">
        {leads.map((lead) => (
          <div
            key={lead.id}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('leadId', lead.id)}
          >
            <LeadCard lead={lead} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PipelinePage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [search, setSearch] = useState('')
  const [showNewLead, setShowNewLead] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLeads().then((data) => {
      setLeads(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  // En vivo: el tablero se refresca solo (no pisa un arrastre en curso).
  const guardando = useRef(false)
  useVivo(() => { if (!guardando.current) return fetchLeads().then(setLeads) }, 15000)

  const filteredLeads = search
    ? leads.filter(
        (l) =>
          l.nombre.toLowerCase().includes(search.toLowerCase()) ||
          l.servicio_detalle?.toLowerCase().includes(search.toLowerCase())
      )
    : leads

  const handleDrop = async (leadId: string, newStage: LeadStage) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? { ...l, stage: newStage, updated_at: new Date().toISOString() }
          : l
      )
    )
    guardando.current = true
    try {
      await patchLead(leadId, { stage: newStage })
    } catch (error) {
      console.error('Error updating lead stage:', error)
      const original = await fetchLeads()
      setLeads(original)
    } finally {
      guardando.current = false
    }
  }

  const handleNewLead = async (leadData: Partial<Lead>) => {
    try {
      const newLead = await createNewLead(leadData)
      setLeads((prev) => [newLead, ...prev])
      setShowNewLead(false)
    } catch (error) {
      console.error('Error creating lead:', error)
    }
  }

  // El tablero muestra las 8 etapas en una sola fila, en el orden real del embudo. Antes las dos
  // etapas de cierre vivían en un bloque aparte debajo y «Perdido» quedaba fuera de la vista: no se
  // entendía que fuera parte del mismo flujo ni se podía arrastrar una tarjeta hasta ahí de corrido.
  const activeStages = STAGE_ORDER

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pipeline de Ventas</h1>
          <p className="text-sm text-text-muted mt-1">
            {leads.filter((l) => !l.stage.startsWith('cerrado')).length} leads activos
            {' · '}$
            {leads
              .filter((l) => !l.stage.startsWith('cerrado'))
              .reduce((s, l) => s + (Number(l.presupuesto_estimado) || 0), 0)
              .toLocaleString()}{' '}
            en pipeline
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:flex-none">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Buscar lead..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>
          <button
            onClick={() => setShowNewLead(true)}
            className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors whitespace-nowrap"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Nuevo Lead</span>
            <span className="sm:hidden">Nuevo</span>
          </button>
        </div>
      </div>

      {/* R1: el tablero muestra dónde está cada lead; la lectura dice qué significa el reparto. */}
      <Lecturas items={lecturaPipeline(leads)} titulo="¿Qué decisiones salen de este embudo?" />

      {/* En móvil el tablero se desplaza en horizontal con columnas de ancho fijo; en pantalla grande
          las 8 etapas se reparten el ancho. items-start evita que una columna larga estire a las demás. */}
      {/* Separación entre tarjetas: 6 px en los dos sentidos. El hueco horizontal es la suma del
          relleno de las dos columnas (2 + 2) más el hueco entre ellas (2); el vertical es space-y-1.5.
          Medido en producción: antes eran 16 px horizontales contra 6 verticales, y se notaba. */}
      <div className="flex items-start gap-0.5 pb-4 overflow-x-auto -mx-1 px-1">
        {activeStages.map((stage) => (
          <PipelineColumn
            key={stage}
            stage={stage}
            leads={filteredLeads.filter((l) => l.stage === stage)}
            onDrop={handleDrop}
          />
        ))}
      </div>


      {showNewLead && (
        <NewLeadModal
          onClose={() => setShowNewLead(false)}
          onSave={handleNewLead}
        />
      )}
    </div>
  )
}
