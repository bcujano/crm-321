'use client'

// Buscar y filtrar el tablero del Pipeline. Es solo una vista: no cambia etapas ni toca el arrastre.
// Escritorio: buscador + filtros en una fila. Celular: buscador y un botón «Filtros (n)» que despliega los demás.
import { useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { SIN_FILTROS, contarFiltros, hayFiltros, type FiltrosPipeline, type OpcionFiltro } from '@/lib/pipeline-filtros'

export type OpcionesPipeline = { asesores: OpcionFiltro[]; fuentes: OpcionFiltro[]; etapas: OpcionFiltro[] }

const CLASE_SELECT = 'min-h-11 sm:min-h-0 w-full rounded-xl border border-border bg-surface px-2.5 py-2 text-sm text-text focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent'

function Selector({ etiqueta, valor, onChange, opciones, todas }: { etiqueta: string; valor: string; onChange: (v: string) => void; opciones: OpcionFiltro[]; todas: string }) {
  return (
    <label className="block min-w-0">
      <span className="sr-only">{etiqueta}</span>
      <select aria-label={etiqueta} value={valor} onChange={(e) => onChange(e.target.value)} className={`${CLASE_SELECT} ${valor ? 'border-accent text-accent font-medium' : ''}`}>
        <option value="">{todas}</option>
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta} ({o.n})</option>)}
      </select>
    </label>
  )
}

export default function FiltrosPipelineBarra({
  filtros, onChange, opciones, mostrados, total, conAsesor,
}: {
  filtros: FiltrosPipeline
  onChange: (f: FiltrosPipeline) => void
  opciones: OpcionesPipeline
  mostrados: number
  total: number
  /** El filtro de asesor solo tiene sentido para Dirección (un asesor ve solo lo suyo). */
  conAsesor: boolean
}) {
  const [abierto, setAbierto] = useState(false)
  const n = contarFiltros(filtros)
  const poner = (c: Partial<FiltrosPipeline>) => onChange({ ...filtros, ...c })
  return (
    <section aria-label="Buscar y filtrar" className="mb-3 rounded-2xl border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
          <input
            type="text" aria-label="Buscar lead" value={filtros.q} onChange={(e) => poner({ q: e.target.value })}
            placeholder="Buscar por nombre, teléfono o lo que pide…"
            className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-8 min-h-11 sm:min-h-0 text-sm text-text focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
          />
          {filtros.q && <button type="button" onClick={() => poner({ q: '' })} aria-label="Borrar búsqueda" className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-9 sm:min-h-0 sm:min-w-0 sm:p-1.5 inline-flex items-center justify-center text-text-muted"><X size={14} /></button>}
        </div>
        <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-controls="filtros-pipeline"
          className="lg:hidden inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-text">
          <SlidersHorizontal size={15} aria-hidden="true" /> Filtros{n ? ` (${n})` : ''}
        </button>
      </div>
      <div id="filtros-pipeline" className={`${abierto ? 'grid' : 'hidden'} lg:grid mt-2 grid-cols-2 gap-2 sm:grid-cols-3 ${conAsesor ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        {conAsesor && <Selector etiqueta="Asesor" valor={filtros.asesor} onChange={(v) => poner({ asesor: v })} opciones={opciones.asesores} todas="Asesor: todos" />}
        <Selector etiqueta="Fuente o canal" valor={filtros.fuente} onChange={(v) => poner({ fuente: v })} opciones={opciones.fuentes} todas="Fuente: todas" />
        <Selector etiqueta="Etapa exacta" valor={filtros.etapa} onChange={(v) => poner({ etapa: v })} opciones={opciones.etapas} todas="Etapa exacta: todas" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted" aria-live="polite">
        <span>{hayFiltros(filtros) ? <>Mostrando <b className="text-text">{mostrados}</b> de {total} leads</> : <>{total} leads</>}</span>
        {hayFiltros(filtros) && <button type="button" onClick={() => onChange({ ...SIN_FILTROS })} className="min-h-11 sm:min-h-0 text-accent underline">Quitar filtros</button>}
        <span className="ml-auto inline-flex items-center gap-1">Los filtros solo cambian lo que ves <Ayuda termino="filtros_pipeline" /></span>
      </div>
    </section>
  )
}
