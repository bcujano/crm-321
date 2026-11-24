'use client'

// Pipeline de Academy: del primer contacto a la venta del sistema IA. Tablero con columnas de ancho fijo, tarjetas legibles y
// arrastrar-y-soltar para cambiar de etapa.
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { GripVertical, Loader2, MessageCircle, Users } from 'lucide-react'
import { PageHeader, Kpi } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { ETAPAS, origenLead, type EtapaAcademy, type LeadAcademy } from '@/lib/academy/tipos'
import { lecturasPipelineAcademy } from '@/lib/lecturas-academy'
import { toast } from '@/lib/toast'

type Fila = LeadAcademy & { academy_cursos?: { titulo: string } | null }

const ENCAJE: Record<string, { texto: string; clase: string }> = {
  caliente: { texto: 'Encaje alto', clase: 'bg-rose-50 text-rose-700 ring-rose-200' },
  tibio: { texto: 'Encaje medio', clase: 'bg-amber-50 text-amber-700 ring-amber-200' },
  frio: { texto: 'Encaje bajo', clase: 'bg-sky-50 text-sky-700 ring-sky-200' },
}

const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?'
const hace = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`
}

function Tarjeta({ l, color, arrastrando, onDragStart, onDragEnd }: { l: Fila; color: string; arrastrando: boolean; onDragStart: () => void; onDragEnd: () => void }) {
  const encaje = ENCAJE[l.temperatura]
  return (
    <Link href={`/academy/leads/${l.id}`} draggable onDragStart={onDragStart} onDragEnd={onDragEnd}
      className={`block min-w-0 cursor-grab rounded-xl border border-border bg-white p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md active:cursor-grabbing ${arrastrando ? 'opacity-40' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white" style={{ background: color }}>{iniciales(l.nombre)}</span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-semibold leading-tight text-text" title={l.nombre}>{l.nombre}</p>
      </div>
      <p className="mt-1.5 line-clamp-2 break-words text-[11px] leading-tight text-text-muted" title={origenLead(l) || ''}>{origenLead(l) || 'Sin curso'}</p>
      <div className="mt-2 flex items-center justify-between gap-1 text-[10px] text-text-muted">
        <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 font-medium ring-1 ring-inset ${encaje?.clase || ''}`}>{encaje?.texto.replace('Encaje ', '') || ''}</span>
        <span className="truncate">{l.lista_espera ? 'En espera' : hace(l.updated_at)}</span>
      </div>
    </Link>
  )
}

export default function PipelineAcademy() {
  const [leads, setLeads] = useState<Fila[] | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [sobre, setSobre] = useState<EtapaAcademy | null>(null)
  const cargar = () => acaFetch<{ leads: Fila[] }>('/api/academy/leads').then((r) => setLeads(r.leads)).catch((e) => toast.error(e.message))
  useEffect(() => { cargar() }, [])

  const mover = async (id: string, etapa: EtapaAcademy) => {
    const antes = leads
    if (antes?.find((l) => l.id === id)?.etapa === etapa) return
    setLeads((p) => (p || []).map((l) => (l.id === id ? { ...l, etapa } : l)))
    try { await acaFetch(`/api/academy/leads/${id}`, { method: 'PATCH', body: { etapa } }) } catch (e) { setLeads(antes); toast.error(e instanceof Error ? e.message : 'No se pudo mover') }
  }

  const resumen = useMemo(() => {
    const ls = leads || []
    const n = (e: EtapaAcademy) => ls.filter((l) => l.etapa === e).length
    return { activas: ls.filter((l) => l.etapa !== 'perdido' && l.etapa !== 'otro_nivel').length, otroNivel: n('otro_nivel'), pagaron: n('pagado') + n('asistio'), consultoria: n('consultoria') + n('sistema_ia'), perdidas: n('perdido') }
  }, [leads])

  if (!leads) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  return (
    <div>
      <PageHeader eyebrow="Academy" title={<>Pipeline <Ayuda termino="pipeline_academy" /></>} subtitle="Del primer contacto a la venta del sistema operativo con IA. Arrastra una tarjeta para cambiar a la persona de etapa." />
      <Lecturas items={lecturasPipelineAcademy(leads)} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="En el embudo" value={resumen.activas} hint="Personas activas" />
        <Kpi label="Ya pagaron" value={resumen.pagaron} hint="Pagaron o asistieron" />
        <Kpi label="En consultoría o sistema IA" value={resumen.consultoria} hint="La meta del embudo" />
        <Kpi label="Otro nivel" value={resumen.otroNivel} hint="Hicieron el diagnóstico pero su nivel de IA es otro: otros cursos y consultoría" />
        <Kpi label="Perdidas" value={resumen.perdidas} hint="Dijeron que no o dejaron de responder" />
      </div>

      <div className="pb-6">
        <div className="grid items-stretch gap-3" style={{ gridAutoFlow: 'column', gridAutoColumns: 'minmax(140px, 1fr)', overflowX: 'auto' }}>
          {ETAPAS.map((e) => {
            const col = leads.filter((l) => l.etapa === e.id)
            const activa = dragId && sobre === e.id
            return (
              <section key={e.id} aria-label={`Etapa ${e.nombre}`}
                onDragOver={(ev) => { ev.preventDefault(); if (sobre !== e.id) setSobre(e.id) }}
                onDragLeave={(ev) => { if (!ev.currentTarget.contains(ev.relatedTarget as Node)) setSobre(null) }}
                onDrop={() => { if (dragId) mover(dragId, e.id); setDragId(null); setSobre(null) }}
                className={`flex min-w-0 flex-col rounded-2xl border bg-surface-alt/70 transition ${activa ? 'border-accent ring-2 ring-accent/20' : 'border-border'}`}>
                <header className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-3.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: e.color }} aria-hidden />
                    <h2 className="truncate text-[13px] font-semibold text-text" title={e.ayuda}>{e.nombre}</h2>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-text-muted ring-1 ring-inset ring-border">{col.length}</span>
                </header>
                <div className="mx-3 h-0.5 rounded-full" style={{ background: e.color, opacity: 0.55 }} aria-hidden />
                <div className="grid min-h-[140px] flex-1 grid-cols-[minmax(0,1fr)] content-start gap-2 overflow-y-auto p-2.5" style={{ maxHeight: '64vh' }}>
                  {col.map((l) => (
                    <Tarjeta key={l.id} l={l} color={e.color} arrastrando={dragId === l.id} onDragStart={() => setDragId(l.id)} onDragEnd={() => { setDragId(null); setSobre(null) }} />
                  ))}
                  {!col.length && (
                    <div className="flex min-h-[100px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border px-2 text-center">
                      <Users size={16} className="text-text-muted/50" aria-hidden />
                      <p className="text-[11px] text-text-muted">{dragId ? 'Suelta aquí' : 'Nadie aquí'}</p>
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
