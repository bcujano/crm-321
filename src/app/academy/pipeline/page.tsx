'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { acaFetch } from '@/lib/academy/cliente'
import { ETAPAS, type EtapaAcademy, type LeadAcademy } from '@/lib/academy/tipos'
import { lecturasPipelineAcademy } from '@/lib/lecturas-academy'
import { toast } from '@/lib/toast'

type Fila = LeadAcademy & { academy_cursos?: { titulo: string } | null }
const PUNTO: Record<string, string> = { caliente: 'bg-red-500', tibio: 'bg-amber-400', frio: 'bg-sky-400' }

export default function PipelineAcademy() {
  const [leads, setLeads] = useState<Fila[] | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const cargar = () => acaFetch<{ leads: Fila[] }>('/api/academy/leads').then((r) => setLeads(r.leads)).catch((e) => toast.error(e.message))
  useEffect(() => { cargar() }, [])

  const mover = async (id: string, etapa: EtapaAcademy) => {
    const antes = leads
    setLeads((p) => (p || []).map((l) => (l.id === id ? { ...l, etapa } : l)))
    try { await acaFetch(`/api/academy/leads/${id}`, { method: 'PATCH', body: { etapa } }) } catch (e) { setLeads(antes); toast.error(e instanceof Error ? e.message : 'No se pudo mover') }
  }
  if (!leads) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  return (
    <div>
      <PageHeader eyebrow="Academy" title={<>Pipeline <Ayuda termino="pipeline_academy" /></>} subtitle="Del primer contacto a la venta del sistema operativo con IA. Arrastra a una persona para cambiarla de etapa." />
      <Lecturas items={lecturasPipelineAcademy(leads)} />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {ETAPAS.map((e) => {
          const col = leads.filter((l) => l.etapa === e.id)
          return (
            <div key={e.id} onDragOver={(ev) => ev.preventDefault()} onDrop={() => { if (dragId) mover(dragId, e.id); setDragId(null) }} className="w-64 shrink-0 bg-surface-alt rounded-xl border border-border">
              <div className="p-3 flex items-center justify-between" style={{ borderTop: `3px solid ${e.color}`, borderRadius: '12px 12px 0 0' }}>
                <span className="text-sm font-semibold" title={e.ayuda}>{e.nombre}</span><span className="text-xs text-text-muted tabular-nums">{col.length}</span>
              </div>
              <div className="p-2 grid gap-2 min-h-24">
                {col.map((l) => (
                  <Link key={l.id} href={`/academy/leads/${l.id}`} draggable onDragStart={() => setDragId(l.id)} className="bg-white rounded-lg border border-border p-3 hover:border-accent/50 block">
                    <div className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${PUNTO[l.temperatura]}`} /><p className="text-sm font-medium truncate">{l.nombre}</p></div>
                    <p className="text-xs text-text-muted mt-1 truncate">{l.academy_cursos?.titulo || 'Sin curso'}{l.lista_espera ? ' · en espera' : ''}</p>
                  </Link>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
