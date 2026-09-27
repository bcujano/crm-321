'use client'

import { useState, useEffect } from 'react'
import { Lead, LeadStage, STAGE_CONFIG, STAGE_ORDER } from '@/types'
import { LeadCard } from '@/components/LeadCard'
import { Plus, Search, Loader2 } from 'lucide-react'
import { NewLeadModal } from '@/components/NewLeadModal'
import { fetchLeads, patchLead, createNewLead } from '@/lib/api'
import { Lecturas } from '@/components/Lecturas'
import { lecturaPipeline } from '@/lib/lecturas'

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
      className="pipeline-column flex-1 min-w-[168px] bg-surface-alt rounded-xl p-2"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const leadId = e.dataTransfer.getData('leadId')
        if (leadId) onDrop(leadId, stage)
      }}
    >
      <div className="bg-white rounded-lg p-3 mb-3 border border-border">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: config.color }} />
              <h3 className="font-medium text-xs text-text-muted">{config.label}</h3>
            </div>
            <p className="text-2xl font-bold">
              ${totalValue > 0 ? totalValue.toLocaleString() : '0'}
            </p>
            <p className="text-xs text-text-muted mt-0.5">{leads.length} lead{leads.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="px-2 py-1 rounded-lg text-xs font-bold" style={{ backgroundColor: config.color + '15', color: config.color }}>
            {leads.length}
          </div>
        </div>
      </div>

      <div className="space-y-2">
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
    try {
      await patchLead(leadId, { stage: newStage })
    } catch (error) {
      console.error('Error updating lead stage:', error)
      const original = await fetchLeads()
      setLeads(original)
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
      <Lecturas items={lecturaPipeline(leads)} titulo="Cómo se lee este embudo" />

      <div className="flex gap-2 pb-4 overflow-x-auto">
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
