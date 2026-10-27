'use client'

// Banco de plantas reales (Byron, 2026-10-27: «las plantas deben venir de algún lugar real, no puede inventarse arquitectura»).
// Cada planta es el redibujo en cm de un dibujo publicado, con su fuente. Byron la compara con el original y la verifica; solo las
// verificadas llegan a los reels de plantas (postpro-321/motor/plantas_reales.py). Viven en estudio_biblioteca (tipo «planta_real»).
import { useState } from 'react'
import { Check, ExternalLink, Loader2, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { ItemBiblioteca } from '@/lib/motores/biblioteca-semillas'

interface Fuente { tipo?: string; titulo?: string; autor?: string; medio?: string; anio?: string | number; pagina?: string; url?: string; url_dibujo?: string; licencia?: string }
const ESTADOS: Record<string, string> = { por_verificar: 'Por verificar', verificada: 'Verificada: los reels la pueden usar', rechazada: 'Rechazada' }

export function PlantasReales({ items, recargar }: { items: ItemBiblioteca[]; recargar: () => void }) {
  const [ocupado, setOcupado] = useState('')
  async function marcar(it: ItemBiblioteca, estado: 'verificada' | 'rechazada') {
    setOcupado(it.id + estado)
    try {
      await acaFetch('/api/marketing/estudio', { body: { accion: 'verificar_planta', id: it.id, estado } })
      toast.success(estado === 'verificada' ? 'Verificada: ya la pueden usar los reels de plantas' : 'Rechazada: ningún reel la usará')
      recargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const orden = ['por_verificar', 'verificada', 'rechazada']
  const lista = [...items].sort((a, b) => orden.indexOf(String(a.contenido?.estado)) - orden.indexOf(String(b.contenido?.estado)))
  return (
    <div className="grid gap-2">
      <p className="text-[11px] text-text-muted">
        Plantas redibujadas de dibujos publicados (libros, manuales, normas, programas oficiales o proyectos publicados). Compara cada dibujo
        con el original de la fuente y verifícalo: los reels de plantas solo usan las verificadas y no pueden cambiar sus muros, puertas ni
        ventanas. <Ayuda termino="planta_real" />
      </p>
      {!lista.length && <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-text-muted">Todavía no hay plantas reales en el banco.</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {lista.map((it) => {
          const c = it.contenido as { estado?: string; fuente?: Fuente; m2?: number; solucion?: string; dibujos?: { planta: string; url: string }[]; avisos_quito?: string[]; notas_trazo?: string }
          const f = c.fuente || {}
          return (
            <div key={it.id} className="grid gap-2 rounded-lg border border-border bg-white p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{it.nombre}</p>
                  <p className="text-text-muted">{it.descripcion || c.solucion}{c.m2 ? ` · ${String(c.m2).replace('.', ',')} m²` : ''}</p>
                </div>
                <span className={`flex-none rounded-full px-2 py-0.5 text-[10px] ${c.estado === 'verificada' ? 'bg-emerald-50 text-emerald-700' : c.estado === 'rechazada' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>{ESTADOS[c.estado || 'por_verificar']}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(c.dibujos || []).map((d) => (
                  <a key={d.url} href={d.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded border border-border">
                    <img src={d.url} alt={`${it.nombre} · ${d.planta}`} className="w-full bg-[#faf7f0] object-contain" />
                    <span className="block px-1 py-0.5 text-[10px] text-text-muted">{d.planta}</span>
                  </a>
                ))}
              </div>
              <div className="rounded-md bg-surface/60 p-2 text-[11px]">
                <p><b>Fuente:</b> {[f.titulo, f.autor, f.medio, f.anio, f.pagina && `p. ${f.pagina}`].filter(Boolean).join(' · ')}</p>
                {f.licencia && <p className="text-text-muted">Uso: {f.licencia}</p>}
                <div className="mt-1 flex flex-wrap gap-2">
                  {f.url && <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent"><ExternalLink size={11} /> Ver la fuente</a>}
                  {f.url_dibujo && <a href={f.url_dibujo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent"><ExternalLink size={11} /> Ver el dibujo original</a>}
                </div>
                {c.notas_trazo && <p className="mt-1 text-text-muted">{c.notas_trazo}</p>}
              </div>
              {!!c.avisos_quito?.length && (
                <details className="rounded-md bg-amber-50 p-2 text-[11px] text-amber-900">
                  <summary className="cursor-pointer">{c.avisos_quito.length} diferencias con las normas de Quito <Ayuda termino="avisos_quito_planta" /></summary>
                  <ul className="mt-1 list-disc pl-4">{c.avisos_quito.map((a) => <li key={a}>{a}</li>)}</ul>
                </details>
              )}
              <div className="flex flex-wrap gap-1.5">
                {c.estado !== 'verificada' && <button type="button" onClick={() => marcar(it, 'verificada')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1 text-[11px] font-medium text-white">{ocupado === it.id + 'verificada' ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Verificar: calza con el original</button>}
                {c.estado !== 'rechazada' && <button type="button" onClick={() => marcar(it, 'rechazada')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px]">{ocupado === it.id + 'rechazada' ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />} Rechazar</button>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
