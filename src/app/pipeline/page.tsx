'use client'

import { useState } from 'react'
import { Lead, LeadStage, STAGE_CONFIG, STAGE_ORDER } from '@/types'
import { LeadCard } from '@/components/LeadCard'
import { mockLeads } from '@/lib/mock-data'
import { Plus, Filter, Search } from 'lucide-react'
import { NewLeadModal } from '@/components/NewLeadModal'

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
  const totalValue = leads.reduce((sum, l) => sum + (l.presupuesto_estimado || 0), 0)

  return (
    <div
      className="pipeline-column flex-1 min-w-0 bg-surface-alt rounded-xl p-2"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const leadId = e.dataTransfer.getData('leadId')
        if (leadId) onDrop(leadId, stage)
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }} />
          <h3 className="font-semibold text-sm">{config.label}</h3>
          <span className="text-xs text-text-muted bg-white px-1.5 py-0.5 rounded-full">
            {leads.length}
          </span>
        </div>
      </div>

      {totalValue > 0 && (
        <p className="text-xs text-text-muted mb-3">
          ${totalValue.toLocaleString()}
        </p>
      )}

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
  const [leads, setLeads] = useState<Lead[]>(mockLeads)
  const [search, setSearch] = useState('')
  const [showNewLead, setShowNewLead] = useState(false)

  const filteredLeads = search
    ? leads.filter(
        (l) =>
          l.nombre.toLowerCase().includes(search.toLowerCase()) ||
          l.servicio_detalle?.toLowerCase().includes(search.toLowerCase())
      )
    : leads

  const handleDrop = (leadId: string, newStage: LeadStage) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? { ...l, stage: newStage, updated_at: new Date().toISOString() }
          : l
      )
    )
  }

  const handleNewLead = (newLead: Lead) => {
    setLeads((prev) => [newLead, ...prev])
    setShowNewLead(false)
  }

  const activeStages = STAGE_ORDER.filter(
    (s) => s !== 'cerrado_ganado' && s !== 'cerrado_perdido'
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Pipeline de Ventas</h1>
          <p className="text-sm text-text-muted mt-1">
            {leads.filter((l) => !l.stage.startsWith('cerrado')).length} leads activos
            {' · '}$
            {leads
              .filter((l) => !l.stage.startsWith('cerrado'))
              .reduce((s, l) => s + (l.presupuesto_estimado || 0), 0)
              .toLocaleString()}{' '}
            en pipeline
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Buscar lead..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
            />
          </div>
          <button
            onClick={() => setShowNewLead(true)}
            className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors"
          >
            <Plus size={16} />
            Nuevo Lead
          </button>
        </div>
      </div>

      <div className="flex gap-2 pb-4">
        {activeStages.map((stage) => (
          <PipelineColumn
            key={stage}
            stage={stage}
            leads={filteredLeads.filter((l) => l.stage === stage)}
            onDrop={handleDrop}
          />
        ))}
      </div>

      <div className="mt-6 flex gap-4">
        {(['cerrado_ganado', 'cerrado_perdido'] as LeadStage[]).map((stage) => {
          const stageLeads = filteredLeads.filter((l) => l.stage === stage)
          const config = STAGE_CONFIG[stage]
          return (
            <div key={stage} className="flex-1 bg-surface-alt rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }} />
                <h3 className="font-semibold text-sm">{config.label}</h3>
                <span className="text-xs text-text-muted">{stageLeads.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {stageLeads.map((lead) => (
                  <div
                    key={lead.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const leadId = e.dataTransfer.getData('leadId')
                      if (leadId) handleDrop(leadId, stage)
                    }}
                  >
                    <LeadCard lead={lead} />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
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
