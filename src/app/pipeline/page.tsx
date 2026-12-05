'use client'

import { useVivo } from '@/lib/useVivo'
import { useState, useEffect, useRef } from 'react'
import { Lead, LeadStage, STAGE_CONFIG, STAGE_ORDER } from '@/types'
import { LeadCard } from '@/components/LeadCard'
import { Plus, Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { useArrastreTarjetas, type Arrastre, type Regreso } from '@/components/pipeline/useArrastreTarjetas'
import FiltrosPipelineBarra from '@/components/pipeline/FiltrosPipeline'
import { SIN_FILTROS, filtrarLeads, opcionesDeFiltros, type FiltrosPipeline } from '@/lib/pipeline-filtros'
import { NewLeadModal } from '@/components/NewLeadModal'
import { fetchLeads, patchLead, createNewLead, fetchAgents } from '@/lib/api'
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
  onMover,
  resaltada,
  propsTarjeta,
  idArrastrado,
}: {
  stage: LeadStage
  leads: Lead[]
  /** Cambio de etapa con «Mover a…» (teclado, lector de pantalla o dedo). */
  onMover: (leadId: string, newStage: LeadStage) => void
  /** Es el destino del arrastre en curso (el puntero está encima y la tarjeta cambiaría de columna). */
  resaltada: boolean
  /** Atributos de arrastre de cada tarjeta (ratón, dedo y lápiz). */
  propsTarjeta: (id: string, nombre: string, detalle?: string) => ReturnType<ReturnType<typeof useArrastreTarjetas>['props']>
  idArrastrado: string | null
}) {
  const config = STAGE_CONFIG[stage]
  const totalValue = leads.reduce((sum, l) => sum + (Number(l.presupuesto_estimado) || 0), 0)

  return (
    <div
      data-columna={stage}
      className={`pipeline-column flex flex-col shrink-0 w-[164px] sm:w-auto sm:flex-1 sm:min-w-[164px] rounded-xl px-0.5 py-2 transition-colors ${resaltada ? 'bg-accent/10 ring-2 ring-accent/40' : 'bg-surface-alt'}`}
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
            {...propsTarjeta(lead.id, lead.nombre, lead.servicio_detalle || '')}
            className={`tarjeta-arrastrable cursor-grab rounded-lg transition-opacity ${idArrastrado === lead.id ? 'opacity-35' : ''}`}
          >
            <LeadCard lead={lead} onMover={(s) => onMover(lead.id, s)} />
          </div>
        ))}
        {resaltada && (
          <div aria-hidden="true" className="flex h-12 items-center justify-center rounded-lg border-2 border-dashed border-accent/60 bg-accent/5 text-[11px] font-medium text-accent">Soltar aquí</div>
        )}
      </div>
    </div>
  )
}

/** Tarjeta flotante limpia (nombre y lo que pide) y aviso para lectores de pantalla. */
function AvisoArrastre({ arrastre, regreso, destino }: { arrastre: Arrastre | null; regreso: Regreso | null; destino?: string }) {
  const flotante = (nombre: string, detalle: string, w: number, left: number, top: number, extra: React.CSSProperties = {}) => (
    <div aria-hidden="true" className="fixed z-[70] pointer-events-none rounded-xl border border-accent bg-white px-3 py-2 shadow-2xl"
      style={{ left, top, width: w, transform: 'rotate(2deg) scale(1.03)', transformOrigin: '30% 30%', ...extra }}>
      <p className="text-sm font-semibold truncate">{nombre}</p>
      {detalle && <p className="text-xs text-text-muted truncate">{detalle}</p>}
    </div>
  )
  return (
    <>
      <div aria-live="polite" className="sr-only">
        {arrastre ? `Arrastrando a ${arrastre.nombre}.${destino ? ` Se soltará en ${destino}.` : ' Suéltala sobre una columna.'}` : ''}
      </div>
      {arrastre && flotante(arrastre.nombre, arrastre.detalle, arrastre.w, arrastre.x - arrastre.ox, arrastre.y - arrastre.oy)}
      {regreso && flotante(regreso.nombre, regreso.detalle, regreso.w, regreso.left, regreso.top, { transition: 'left .25s ease, top .25s ease, opacity .25s ease', opacity: regreso.listo ? 0.1 : 1 })}
    </>
  )
}

const CLAVE_FILTROS = 'pipeline-filtros'
function leerFiltros(): FiltrosPipeline {
  try {
    const j = JSON.parse(sessionStorage.getItem(CLAVE_FILTROS) || '{}') as Partial<FiltrosPipeline>
    const t = (v: unknown) => (typeof v === 'string' ? v.slice(0, 120) : '')
    return { q: t(j.q), asesor: t(j.asesor), fuente: t(j.fuente), etapa: t(j.etapa) }
  } catch { return { ...SIN_FILTROS } }
}

export default function PipelinePage() {
  const { isAdmin } = useAuth()
  const [leads, setLeads] = useState<Lead[]>([])
  const [filtros, setFiltros] = useState<FiltrosPipeline>(SIN_FILTROS)
  const [asesores, setAsesores] = useState<Map<string, string>>(new Map())
  const tablero = useRef<HTMLDivElement>(null)
  const [showNewLead, setShowNewLead] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { setFiltros(leerFiltros()) }, [])
  useEffect(() => { try { sessionStorage.setItem(CLAVE_FILTROS, JSON.stringify(filtros)) } catch { /* sin almacenamiento: no pasa nada */ } }, [filtros])
  useEffect(() => { if (isAdmin) fetchAgents().then((a) => setAsesores(new Map(a.map((x) => [x.id, x.nombre])))).catch(() => {}) }, [isAdmin])

  useEffect(() => {
    fetchLeads().then((data) => {
      setLeads(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  // En vivo: el tablero se refresca solo (no pisa un arrastre en curso).
  const guardando = useRef(false)
  useVivo(() => { if (!guardando.current) return fetchLeads().then(setLeads) }, 60000)

  const filteredLeads = filtrarLeads(leads, filtros)
  const opciones = opcionesDeFiltros(leads, (id) => asesores.get(id))

  const handleDrop = async (leadId: string, newStage: LeadStage) => {
    // Una venta cerrada lleva monto y fecha: se cierra desde la ficha del lead, nunca soltando una tarjeta.
    if (newStage === 'cerrado_ganado') { toast.error('Para cerrar una venta abre la ficha del lead y registra el monto cerrado.'); return false }
    if (leads.find((l) => l.id === leadId)?.stage === newStage) return false
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? { ...l, stage: newStage, updated_at: new Date().toISOString() }
          : l
      )
    )
    guardando.current = true
    try {
      // El servidor cambia la secuencia de seguimiento según la nueva etapa y el historial del lead.
      await patchLead(leadId, { stage: newStage, desde_tablero: true } as Partial<Lead>)
    } catch (error) {
      console.error('Error updating lead stage:', error)
      const original = await fetchLeads()
      setLeads(original)
    } finally {
      guardando.current = false
    }
    return true
  }

  const { arrastre, columnaSobre, regreso, props: propsTarjeta } = useArrastreTarjetas({
    contenedor: tablero,
    alSoltar: (leadId, columna) => {
      if (!columna || !(STAGE_ORDER as string[]).includes(columna)) return false
      if (leads.find((l) => l.id === leadId)?.stage === columna) return false
      if (columna === 'cerrado_ganado') { void handleDrop(leadId, 'cerrado_ganado'); return false }
      void handleDrop(leadId, columna as LeadStage)
      return true
    },
  })
  const origenArrastre = arrastre ? leads.find((l) => l.id === arrastre.id)?.stage || null : null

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

      <FiltrosPipelineBarra filtros={filtros} onChange={setFiltros} opciones={opciones} mostrados={filteredLeads.length} total={leads.length} conAsesor={isAdmin} />

      {/* R1: el tablero muestra dónde está cada lead; la lectura dice qué significa el reparto. */}
      <Lecturas items={lecturaPipeline(leads)} titulo="¿Qué decisiones salen de este embudo?" />

      {/* En móvil el tablero se desplaza en horizontal con columnas de ancho fijo; en pantalla grande
          las 8 etapas se reparten el ancho. items-start evita que una columna larga estire a las demás. */}
      {/* Separación entre tarjetas: 6 px en los dos sentidos. El hueco horizontal es la suma del
          relleno de las dos columnas (2 + 2) más el hueco entre ellas (2); el vertical es space-y-1.5.
          Medido en producción: antes eran 16 px horizontales contra 6 verticales, y se notaba. */}
      <div ref={tablero} className="flex items-start gap-0.5 pb-4 overflow-x-auto -mx-1 px-1">
        {activeStages.map((stage) => (
          <PipelineColumn
            key={stage}
            stage={stage}
            leads={filteredLeads.filter((l) => l.stage === stage)}
            onMover={handleDrop}
            resaltada={!!arrastre && columnaSobre === stage && stage !== origenArrastre}
            propsTarjeta={propsTarjeta}
            idArrastrado={arrastre?.id || null}
          />
        ))}
      </div>
      <AvisoArrastre arrastre={arrastre} regreso={regreso} destino={columnaSobre ? STAGE_CONFIG[columnaSobre as LeadStage]?.label : undefined} />


      {showNewLead && (
        <NewLeadModal
          onClose={() => setShowNewLead(false)}
          onSave={handleNewLead}
        />
      )}
    </div>
  )
}
