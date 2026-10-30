'use client'

// Elegir una publicación de las fábricas para convertirla en anuncio (2026-10-30). Primero las «Ads», ordenadas por su semáforo contra la
// mediana de la cuenta: la que ganó en orgánico pasa a pauta con la misma publicación (conserva guardados y comentarios).
import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { fetchContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import Ayuda from '@/components/Ayuda'
import type { PiezaContenido } from '@/types'
import type { Semaforo } from '@/lib/semaforo-viral'
import { ETIQUETAS_CONTENIDO } from '@/lib/marketing/etiquetas'
import { FichaPieza } from '@/app/marketing/animaciones/FichaPieza'

const idIG = (p: PiezaContenido) => ((p as unknown as { resultado?: { media_id?: string; platform?: string; tipo?: string }[] }).resultado || []).find((r) => r.platform === 'instagram' && r.media_id && r.tipo !== 'story')?.media_id
const ORDEN_COLOR: Record<string, number> = { verde: 0, amarillo: 1, gris: 2, rojo: 3 }

export function PublicacionesFabrica({ elegida, alElegir }: { elegida: string; alElegir: (p: { id: string; tema: string; portada: string }) => void }) {
  const [piezas, setPiezas] = useState<PiezaContenido[] | null>(null)
  const [sem, setSem] = useState<Record<string, Semaforo | { error: string }>>({})
  const [ficha, setFicha] = useState('')
  useEffect(() => {
    fetchContenidoIA(new Date(Date.now() - 60 * 86400e3).toISOString(), new Date().toISOString())
      .then((d) => {
        const todas = [...(d.piezas || []), ...(d.por_aprobar || [])] as PiezaContenido[]
        const unicas = [...new Map(todas.map((p) => [p.id, p])).values()].filter((p) => p.estado === 'publicado' && ['reel', 'carrusel'].includes(p.tipo) && idIG(p))
        setPiezas(unicas)
        const reels = unicas.filter((p) => p.tipo === 'reel').map(idIG).join(','), carr = unicas.filter((p) => p.tipo === 'carrusel').map(idIG).join(',')
        if (reels) acaFetch<{ semaforos: Record<string, Semaforo | { error: string }> }>(`/api/marketing/semaforo?ids=${reels}`).then((r) => setSem((x) => ({ ...x, ...r.semaforos }))).catch(() => undefined)
        if (carr) acaFetch<{ semaforos: Record<string, Semaforo | { error: string }> }>(`/api/marketing/semaforo?tipo=carrusel&ids=${carr}`).then((r) => setSem((x) => ({ ...x, ...r.semaforos }))).catch(() => undefined)
      }).catch(() => setPiezas([]))
  }, [])
  const ordenadas = useMemo(() => (piezas || []).map((p) => {
    const s = sem[idIG(p)!], color = s && !('error' in s) ? s.color : 'gris'
    const ads = ((p.parametros as { etiquetas?: string[] } | undefined)?.etiquetas || []).includes('ads')
    return { p, s: s && !('error' in s) ? s : null, color, ads }
  }).sort((a, b) => Number(b.ads) - Number(a.ads) || ORDEN_COLOR[a.color] - ORDEN_COLOR[b.color]), [piezas, sem])

  if (!piezas) return <p className="py-4 text-center text-xs text-text-muted"><Loader2 className="mr-1 inline animate-spin" size={12} />Buscando lo publicado por las fábricas…</p>
  if (!ordenadas.length) return <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-text-muted">Todavía no hay reels ni carruseles publicados en los últimos 60 días.</p>
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] text-text-muted">Se usa la misma publicación de Instagram: el anuncio conserva sus guardados y comentarios. Primero las «Ads»; verde = rindió más que tus anteriores. <Ayuda termino="anuncio_con_publicacion" /></p>
      <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
        {ordenadas.map(({ p, s, color, ads }) => {
          const url = (p.media_urls || [])[0] || ''
          const portada = ((p as unknown as { generacion?: { estudio?: { portadas?: { url: string }[] } } }).generacion?.estudio?.portadas || [])[0]?.url || (/\.(mp4|mov|webm)(\?|$)/i.test(url) ? '' : url)
          const tema = String(p.parametros?.tema || p.propiedad_nombre || '')
          return (
            <div key={p.id} className={`flex items-center gap-2 rounded-lg border-2 p-1.5 ${elegida === p.id ? 'border-accent bg-accent/5' : 'border-border'}`}>
              <button type="button" onClick={() => alElegir({ id: p.id, tema, portada: portada || url })} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-black">{portada ? <img src={portada} alt="" className="h-full w-full object-cover" /> : null}</div>
                <div className="min-w-0 text-xs">
                  <p className="line-clamp-2 font-medium leading-snug">{tema}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-text-muted">
                    <span className={`inline-block h-2 w-2 rounded-full ${color === 'verde' ? 'bg-emerald-500' : color === 'rojo' ? 'bg-red-500' : color === 'amarillo' ? 'bg-amber-400' : 'bg-gray-300'}`} />
                    {p.tipo === 'carrusel' ? 'Carrusel' : 'Reel'}
                    {ads && <span className={`rounded-full border px-1.5 text-[9px] font-semibold ${ETIQUETAS_CONTENIDO[0].clase}`}>ADS</span>}
                    {s ? ` · ${s.metricas.vistas ?? s.metricas.alcance ?? '—'} ${s.metricas.vistas != null ? 'vistas' : 'de alcance'} · ${s.metricas.guardados ?? 0} guardados · ${s.metricas.envios ?? 0} envíos` : ''}
                  </p>
                </div>
              </button>
              <button type="button" onClick={() => setFicha(p.id)} className="shrink-0 text-[10px] text-accent hover:underline">Ficha</button>
            </div>
          )
        })}
      </div>
      {ficha && <FichaPieza id={ficha} cerrar={() => setFicha('')} />}
    </div>
  )
}
