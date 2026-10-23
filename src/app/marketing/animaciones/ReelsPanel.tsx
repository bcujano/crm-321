'use client'

// Reels del Estudio (tema libre): lista de lo pedido, con su estado, vista del video y las acciones. Se refresca solo mientras hay algo en proceso.
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Download, Loader2, RotateCcw, XCircle } from 'lucide-react'
import { accionContenidoIA, fetchContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import type { PiezaContenido } from '@/types'
import { ESTADOS, esVideo } from '@/app/marketing-ia/constantes'

const EN_PROCESO = ['por_generar', 'generando']

export function ReelsPanel({ refresco }: { refresco: number }) {
  const [piezas, setPiezas] = useState<PiezaContenido[]>([])
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try {
      const d = await fetchContenidoIA(new Date(Date.now() - 45 * 86400e3).toISOString(), new Date(Date.now() + 30 * 86400e3).toISOString())
      const todas = [...(d.piezas || []), ...(d.por_aprobar || [])] as PiezaContenido[]
      const unicas = new Map(todas.map((p) => [p.id, p]))
      setPiezas([...unicas.values()].filter((p) => p.parametros?.origen === 'tema').sort((a, b) => String(b.created_at || b.fecha_programada).localeCompare(String(a.created_at || a.fecha_programada))))
    } catch (e) { toast.error((e as Error).message) }
    setCargando(false)
  }, [])

  useEffect(() => { cargar() }, [cargar, refresco])
  // Mientras haya reels en cola o generándose, se consulta cada 20 s.
  useEffect(() => {
    if (!piezas.some((p) => EN_PROCESO.includes(p.estado))) return
    const t = setInterval(cargar, 20000)
    return () => clearInterval(t)
  }, [piezas, cargar])

  async function accion(id: string, a: 'aprobar' | 'regenerar' | 'cancelar') {
    setOcupado(id + a)
    try { await accionContenidoIA(a, { id }); toast.success(a === 'aprobar' ? 'Aprobado: queda programado' : a === 'regenerar' ? 'De vuelta a la cola' : 'Cancelado'); cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  if (cargando) return <p className="py-10 text-center text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={14} />Cargando reels…</p>
  if (!piezas.length) return <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-muted">Aún no hay reels de tema libre. Escribe un tema arriba y toca «Crear reel».</p>
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {piezas.map((p) => {
        const est = ESTADOS[p.estado] || ESTADOS.por_generar
        const url = (p.media_urls || [])[0]
        return (
          <div key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-white">
            <div className="flex aspect-[9/16] max-h-[420px] items-center justify-center bg-black">
              {url && esVideo(url)
                ? <video src={url} controls playsInline className="h-full w-full object-contain" />
                : <div className="p-6 text-center text-xs text-white/70">{EN_PROCESO.includes(p.estado) ? <><Loader2 className="mx-auto mb-2 animate-spin" size={20} />{p.estado === 'generando' ? 'Dibujando el reel… tarda unos minutos' : 'En cola. Empieza en cuanto el motor lo tome'}</> : 'Sin video todavía'}</div>}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <span className={`w-fit rounded-full border px-2 py-0.5 text-[11px] ${est.chip}`}>{est.label}</span>
              <p className="text-sm font-medium leading-snug">{p.parametros?.tema || p.propiedad_nombre}</p>
              {p.estado === 'error_generacion' && <p className="rounded-md bg-red-50 p-2 text-[11px] text-red-700">{p.error_mensaje || 'No se pudo generar.'}</p>}
              {p.caption && <p className="line-clamp-3 whitespace-pre-line text-xs text-text-muted">{p.caption}</p>}
              <div className="mt-auto flex flex-wrap gap-2 pt-1 text-xs">
                {p.estado === 'por_aprobar' && <button onClick={() => accion(p.id, 'aprobar')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-medium text-white disabled:opacity-50"><CheckCircle2 size={13} /> Aprobar</button>}
                {['por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && <button onClick={() => accion(p.id, 'regenerar')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 hover:border-accent disabled:opacity-50"><RotateCcw size={13} /> Rehacer</button>}
                {url && <a href={url} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 hover:border-accent"><Download size={13} /> Descargar</a>}
                {['por_generar', 'por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && <button onClick={() => accion(p.id, 'cancelar')} disabled={!!ocupado} className="ml-auto inline-flex items-center gap-1 text-red-600 disabled:opacity-50" aria-label="Cancelar"><XCircle size={14} /></button>}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
