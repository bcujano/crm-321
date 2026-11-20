'use client'

// Ficha de una referencia (Byron, 2026-11-17: «la tarjeta debe abrir la ficha de la referencia, un análisis de la pieza completo, más completo
// que el completo… que ahí sí me sirve para generar un reel, una historia, lo que yo quiera, y me debe dar todas las opciones posibles para usar
// ese referente; siento que está muy escondido y no lo uso»).
// Arriba la pieza entera (video, todas las láminas o la foto) y lo que ya se sabe de ella; al centro el análisis que hace tu PC
// (motor/ficha_referencia.py: cuadros, cortes y sonido medidos + Claude Code); abajo cada uso posible con su botón.
import { useEffect, useState } from 'react'
import { ExternalLink, Film, GalleryHorizontalEnd, Loader2, Paperclip, RotateCcw, Sparkles, Wand2, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import type { ItemBiblioteca } from '@/lib/motores/biblioteca-semillas'
import { ViralidadReferencia } from '../viralidad/ViralidadReferencia'

export interface Tramo { desde?: number; hasta?: number; se_ve?: string; se_oye?: string; texto_pantalla?: string; funcion?: string }
export interface UsoReferencia { marca?: string; cuenta?: string; tipo?: string; titulo?: string; gancho?: string; desarrollo?: string; cierre?: string }
export interface AnalisisReferencia {
  estado?: 'por_analizar' | 'analizando' | 'listo' | 'error'; pedido_at?: string; hecho_at?: string; error?: string
  resumen?: string; formato?: string; genero?: string; emocion?: string; duracion_s?: number
  gancho?: { se_ve?: string; se_oye?: string; texto?: string; por_que?: string }
  tramos?: Tramo[]; guion?: string; texto_pantalla?: string[]
  recursos_atencion?: string[]; ritmo?: { cortes?: number; cortes_por_segundo?: number; descripcion?: string }
  sonido?: { musica?: string; efectos?: string; voz?: string }
  estilo_visual?: { paleta?: string[]; tipografia?: string; encuadre?: string; movimiento?: string }
  cierre?: { que_hace?: string; llamada_accion?: string }
  por_que_funciona?: string[]; que_tomar?: string[]; que_no_copiar?: string[]; usos?: UsoReferencia[]
}
interface Guardado { por?: string; clase?: string; tema?: string; motivo?: string; anuncio?: boolean; sirve?: Record<string, boolean>; visto_at?: string; usado_en?: unknown[] }

const ESTADO: Record<string, string> = { por_analizar: 'En la cola de tu PC', analizando: 'Tu PC la está analizando', listo: 'Análisis listo', error: 'El análisis falló' }
const SIRVE: Record<string, string> = { estilo: 'Su dibujo o estilo gráfico', idea: 'Su idea o tema', formato: 'Su estructura', anuncio: 'Su forma de vender' }
const TIPO_USO: Record<string, string> = { reel: 'Reel', historia: 'Historia', carrusel: 'Carrusel', anuncio: 'Anuncio', estilo: 'Estilo' }
const seg = (n?: number) => (typeof n === 'number' ? `${n.toFixed(n < 10 ? 1 : 0)} s` : '')

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return <div className="rounded-lg border border-border p-3"><p className="mb-1.5 text-xs font-semibold">{titulo} {ayuda && <Ayuda termino={ayuda} />}</p>{children}</div>
}
const Lista = ({ xs }: { xs?: string[] }) => xs?.length ? <ul className="list-disc space-y-0.5 pl-4 text-[11px]">{xs.map((x, i) => <li key={i}>{x}</li>)}</ul> : null

export function FichaReferencia({ it, onCerrar, adjuntado, alternar, recrearReel, recrearCarrusel, crearEstilo, ocupado, destino }: {
  it: ItemBiblioteca; onCerrar: () => void; adjuntado: boolean; alternar: () => void
  recrearReel?: (tema: string) => void; recrearCarrusel?: (tema: string) => void
  crearEstilo: (kit: 'reel' | 'carrusel') => void; ocupado: boolean
  destino?: React.ReactNode   // a qué cuentas aporta y para qué tipo de contenido (2026-11-19)
}) {
  const c = it.contenido as Record<string, unknown>
  const [analisis, setAnalisis] = useState<AnalisisReferencia | undefined>(c.analisis as AnalisisReferencia | undefined)
  const [pidiendo, setPidiendo] = useState(false)
  const [lamina, setLamina] = useState(0)
  const g = (c.guardado || {}) as Guardado
  const url = typeof c.url === 'string' ? c.url : ''
  const urls = Array.isArray(c.urls) ? (c.urls as string[]) : []
  const esVideo = c.clase === 'video' || /\.(mp4|mov|webm)(\?|$)/i.test(url)
  const esCarrusel = urls.length >= 2
  const enlace = typeof c.enlace === 'string' ? c.enlace : ''
  const temaBase = analisis?.resumen || String(c.texto || it.nombre).split('\n')[0].slice(0, 160)

  // Mientras la PC trabaja, la ficha se refresca sola cada 20 s
  useEffect(() => {
    if (!analisis || !['por_analizar', 'analizando'].includes(analisis.estado || '')) return
    const t = setInterval(async () => {
      try {
        const r = await acaFetch<{ items: ItemBiblioteca[] }>('/api/marketing/estudio')
        const x = r.items.find((i) => i.id === it.id)
        if (x) setAnalisis((x.contenido as Record<string, unknown>).analisis as AnalisisReferencia | undefined)
      } catch { /* se reintenta en la próxima vuelta */ }
    }, 20000)
    return () => clearInterval(t)
  }, [analisis, it.id])

  async function analizar() {
    setPidiendo(true)
    try {
      const r = await acaFetch<{ analisis: AnalisisReferencia }>('/api/marketing/estudio', { body: { accion: 'analizar_referencia', id: it.id } })
      setAnalisis(r.analisis); toast.success('Tu PC la analiza en cuanto termine lo que está haciendo')
    } catch (e) { toast.error((e as Error).message) }
    setPidiendo(false)
  }

  const a = analisis?.estado === 'listo' ? analisis : null
  const usos = a?.usos || []

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-3" onClick={onCerrar}>
      <div className="my-4 w-full max-w-6xl rounded-xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{it.nombre} <Ayuda termino="ficha_referencia" /></p>
            <p className="mt-0.5 text-[11px] text-text-muted">
              {c.cuenta ? <>De @{String(c.cuenta)}</> : 'Archivo propio'}{g.por ? <> · guardado por @{g.por}</> : null}{g.visto_at ? <> · {new Date(g.visto_at).toLocaleDateString('es-EC')}</> : null}
              {enlace && <> · <a href={enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-accent underline">ver en Instagram <ExternalLink size={10} /></a></>}
            </p>
          </div>
          <button type="button" onClick={onCerrar} className="rounded-lg border border-border p-1.5" aria-label="Cerrar"><X size={14} /></button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr]">
          {/* La pieza entera, sin recortes */}
          <div className="flex flex-col gap-2">
            <div className="flex max-h-[70vh] items-center justify-center overflow-hidden rounded-lg bg-black">
              {esVideo && url ? <video src={url} controls playsInline preload="metadata" poster={it.preview_url || undefined} className="max-h-[70vh] w-full object-contain" />
                : esCarrusel ? <img src={urls[lamina]} alt="" className="max-h-[70vh] w-full object-contain" />
                : (url || it.preview_url) ? <img src={url || it.preview_url || ''} alt="" className="max-h-[70vh] w-full object-contain" />
                : <p className="p-6 text-center text-xs text-white/70">Sin medio guardado</p>}
            </div>
            {esCarrusel && (
              <div className="flex flex-wrap gap-1">{urls.map((u, i) => (
                <button key={u} type="button" onClick={() => setLamina(i)} className={`h-14 w-11 overflow-hidden rounded border ${i === lamina ? 'border-accent ring-2 ring-accent/30' : 'border-border'}`}>
                  <img src={u} alt={`Lámina ${i + 1}`} className="h-full w-full object-cover" /></button>))}</div>)}
            {typeof c.texto === 'string' && c.texto && (
              <details className="rounded-lg border border-border p-2"><summary className="cursor-pointer text-[11px] font-medium">Texto de la publicación original</summary>
                <p className="mt-1 whitespace-pre-line text-[11px] text-text-muted">{c.texto}</p></details>)}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {/* Byron decide a qué cuentas aporta (2026-11-19) */}
            {destino && <Seccion titulo="Tu decisión sobre esta referencia">{destino}</Seccion>}

            {/* Todos los usos posibles */}
            <Seccion titulo="Úsala para" ayuda="usos_referencia">
              <div className="flex flex-wrap gap-1.5">
                {recrearReel && <button type="button" onClick={() => recrearReel(temaBase)} className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white"><Film size={13} /> Hacer un reel con ella</button>}
                {recrearCarrusel && <button type="button" onClick={() => recrearCarrusel(temaBase)} className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white"><GalleryHorizontalEnd size={13} /> Hacer un carrusel con ella</button>}
                {esVideo && url && <button type="button" disabled={ocupado} onClick={() => crearEstilo('reel')} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs"><Wand2 size={13} /> Crear estilo de reel (con tu configuración)</button>}
                {esCarrusel && <button type="button" disabled={ocupado} onClick={() => crearEstilo('carrusel')} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs"><Wand2 size={13} /> Crear estilo de carrusel (con tu configuración)</button>}
                <button type="button" onClick={alternar} className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs ${adjuntado ? 'border-accent text-accent' : 'border-border'}`}><Paperclip size={13} /> {adjuntado ? 'Adjuntada al próximo pedido' : 'Adjuntar al próximo pedido'}</button>
              </div>
              <p className="mt-1.5 text-[10px] text-text-muted">«Hacer un reel» y «Hacer un carrusel» dejan el pedido armado arriba con esta pieza como referencia: eliges la cuenta y tocas Crear. Con el análisis listo, abajo tienes además ideas por marca, cada una con su botón.</p>
            </Seccion>

            {/* Lo que ya se sabe al guardarla */}
            {(g.clase || g.tema || g.sirve) && (
              <Seccion titulo="Por qué se guardó" ayuda="clasificacion_guardado">
                <div className="flex flex-wrap gap-1 text-[10px]">
                  {g.clase && <span className="rounded-full border border-border px-2 py-0.5">{g.clase === 'motion_graphics' ? 'Motion graphics' : g.clase === 'contenido' ? 'Contenido' : 'Sin clasificar'}</span>}
                  {g.tema && <span className="rounded-full border border-border px-2 py-0.5">Tema: {g.tema}</span>}
                  {g.anuncio && <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-800">Es publicidad</span>}
                  {Object.entries(g.sirve || {}).filter(([, v]) => v).map(([k]) => <span key={k} className="rounded-full border border-green-300 bg-green-50 px-2 py-0.5 text-green-800">Sirve: {SIRVE[k] || k}</span>)}
                  {Array.isArray(g.usado_en) && g.usado_en.length > 0 && <span className="rounded-full border border-border px-2 py-0.5">Usada en {g.usado_en.length} pieza{g.usado_en.length === 1 ? '' : 's'}</span>}
                </div>
                {g.motivo && <p className="mt-1 text-[11px] text-text-muted">{g.motivo}</p>}
              </Seccion>)}

            {(it.contenido as { url?: string; enlace?: string } | undefined)?.url || (it.contenido as { enlace?: string } | undefined)?.enlace ? <ViralidadReferencia id={it.id} /> : null}
            {/* El análisis completo */}
            {!a ? (
              <Seccion titulo="Análisis completo de la pieza" ayuda="analisis_referencia">
                {analisis?.estado && analisis.estado !== 'error'
                  ? <p className="flex items-center gap-2 text-xs"><Loader2 size={13} className="animate-spin" /> {ESTADO[analisis.estado]}. Tu PC mira cada segundo, mide los cortes y el sonido, transcribe lo que se dice y escribe el análisis con ideas para cada marca. Esta ficha se actualiza sola.</p>
                  : <>
                    {analisis?.estado === 'error' && <p className="mb-2 text-[11px] text-red-700">El intento anterior falló: {analisis.error || 'sin detalle'}</p>}
                    <p className="mb-2 text-[11px] text-text-muted">Todavía no está analizada. Tu PC la mira entera: qué se ve y qué se oye en cada tramo, el gancho, el ritmo de cortes, el sonido, el guion, por qué funciona y cómo usarla en cada una de tus marcas.</p>
                    <button type="button" disabled={pidiendo} onClick={analizar} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs text-white">{pidiendo ? <Loader2 size={13} className="animate-spin" /> : analisis?.estado === 'error' ? <RotateCcw size={13} /> : <Sparkles size={13} />} {analisis?.estado === 'error' ? 'Volver a analizar' : 'Analizar a fondo'}</button>
                  </>}
              </Seccion>
            ) : (
              <>
                <Seccion titulo="Qué es" ayuda="analisis_referencia">
                  {a.resumen && <p className="text-xs">{a.resumen}</p>}
                  <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
                    {a.formato && <span className="rounded-full border border-border px-2 py-0.5">{a.formato}</span>}
                    {a.genero && <span className="rounded-full border border-border px-2 py-0.5">Género: {a.genero}</span>}
                    {a.emocion && <span className="rounded-full border border-border px-2 py-0.5">Emoción: {a.emocion}</span>}
                    {typeof a.duracion_s === 'number' && <span className="rounded-full border border-border px-2 py-0.5">Dura {seg(a.duracion_s)}</span>}
                    {typeof a.ritmo?.cortes === 'number' && <span className="rounded-full border border-border px-2 py-0.5">{a.ritmo.cortes} cortes{typeof a.ritmo.cortes_por_segundo === 'number' ? ` · ${a.ritmo.cortes_por_segundo} por segundo` : ''}</span>}
                  </div>
                </Seccion>

                {a.gancho && (
                  <Seccion titulo="El gancho (los primeros segundos)" ayuda="gancho_referencia">
                    <div className="grid gap-2 text-[11px] sm:grid-cols-2">
                      {a.gancho.se_ve && <p><b>Se ve:</b> {a.gancho.se_ve}</p>}
                      {a.gancho.se_oye && <p><b>Se oye:</b> {a.gancho.se_oye}</p>}
                      {a.gancho.texto && <p><b>Texto en pantalla:</b> {a.gancho.texto}</p>}
                      {a.gancho.por_que && <p><b>Por qué engancha:</b> {a.gancho.por_que}</p>}
                    </div>
                  </Seccion>)}

                {!!a.tramos?.length && (
                  <Seccion titulo="Tramo por tramo: qué ve el ojo y qué oye el oído">
                    <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-[11px]"><thead><tr className="text-left text-text-muted"><th className="py-1 pr-2 font-normal">Tramo</th><th className="pr-2 font-normal">Se ve</th><th className="pr-2 font-normal">Se oye</th><th className="pr-2 font-normal">Texto</th><th className="font-normal">Para qué sirve</th></tr></thead>
                      <tbody>{a.tramos.map((t, i) => <tr key={i} className="border-t border-border align-top"><td className="whitespace-nowrap py-1 pr-2">{seg(t.desde)}–{seg(t.hasta)}</td><td className="pr-2">{t.se_ve}</td><td className="pr-2">{t.se_oye}</td><td className="pr-2">{t.texto_pantalla}</td><td>{t.funcion}</td></tr>)}</tbody></table></div>
                  </Seccion>)}

                <div className="grid gap-3 md:grid-cols-2">
                  {(a.ritmo?.descripcion || a.recursos_atencion?.length) && <Seccion titulo="Ritmo y recursos para retener">{a.ritmo?.descripcion && <p className="mb-1 text-[11px]">{a.ritmo.descripcion}</p>}<Lista xs={a.recursos_atencion} /></Seccion>}
                  {a.sonido && <Seccion titulo="Sonido"><div className="space-y-0.5 text-[11px]">{a.sonido.voz && <p><b>Voz:</b> {a.sonido.voz}</p>}{a.sonido.musica && <p><b>Música:</b> {a.sonido.musica}</p>}{a.sonido.efectos && <p><b>Efectos:</b> {a.sonido.efectos}</p>}</div></Seccion>}
                  {a.estilo_visual && <Seccion titulo="Estilo visual"><div className="space-y-0.5 text-[11px]">
                    {!!a.estilo_visual.paleta?.length && <p className="flex flex-wrap items-center gap-1"><b>Paleta:</b> {a.estilo_visual.paleta.map((p) => <span key={p} className="inline-flex items-center gap-1">{/^#[0-9a-f]{3,8}$/i.test(p) && <span className="inline-block h-3 w-3 rounded-sm border border-border" style={{ background: p }} />}{p}</span>)}</p>}
                    {a.estilo_visual.tipografia && <p><b>Tipografía:</b> {a.estilo_visual.tipografia}</p>}{a.estilo_visual.encuadre && <p><b>Encuadre:</b> {a.estilo_visual.encuadre}</p>}{a.estilo_visual.movimiento && <p><b>Movimiento:</b> {a.estilo_visual.movimiento}</p>}</div></Seccion>}
                  {a.cierre && <Seccion titulo="Cómo cierra"><div className="space-y-0.5 text-[11px]">{a.cierre.que_hace && <p>{a.cierre.que_hace}</p>}{a.cierre.llamada_accion && <p><b>Llamada a la acción:</b> {a.cierre.llamada_accion}</p>}</div></Seccion>}
                  {!!a.por_que_funciona?.length && <Seccion titulo="Por qué funciona"><Lista xs={a.por_que_funciona} /></Seccion>}
                  {(!!a.que_tomar?.length || !!a.que_no_copiar?.length) && <Seccion titulo="Qué tomar y qué no">{!!a.que_tomar?.length && <><p className="text-[11px] font-medium text-green-800">Tomar</p><Lista xs={a.que_tomar} /></>}{!!a.que_no_copiar?.length && <><p className="mt-1 text-[11px] font-medium text-red-700">No copiar</p><Lista xs={a.que_no_copiar} /></>}</Seccion>}
                </div>

                {(a.guion || a.texto_pantalla?.length) && (
                  <details className="rounded-lg border border-border p-3"><summary className="cursor-pointer text-xs font-semibold">Guion completo y textos en pantalla (solo para estudiarlo; no se copia)</summary>
                    {a.guion && <p className="mt-2 whitespace-pre-line text-[11px] leading-relaxed text-text-muted">{a.guion}</p>}
                    {!!a.texto_pantalla?.length && <div className="mt-2"><Lista xs={a.texto_pantalla} /></div>}</details>)}

                {!!usos.length && (
                  <Seccion titulo="Ideas para tus marcas, listas para pedir" ayuda="usos_referencia">
                    <div className="grid gap-2 md:grid-cols-2">{usos.map((u, i) => {
                      const tema = [u.titulo, u.gancho && `Gancho: ${u.gancho}`, u.desarrollo, u.cierre && `Cierre: ${u.cierre}`].filter(Boolean).join('\n')
                      const tipo = (u.tipo || 'reel').toLowerCase()
                      const accion = tipo === 'carrusel' ? recrearCarrusel : recrearReel
                      return (
                        <div key={i} className="flex flex-col gap-1 rounded-lg border border-border p-2 text-[11px]">
                          <p className="flex flex-wrap items-center gap-1"><span className="rounded-full bg-surface-alt px-2 py-0.5 text-[10px]">{TIPO_USO[tipo] || u.tipo}</span>{u.marca && <span className="text-[10px] text-text-muted">{u.marca}{u.cuenta ? ` · @${u.cuenta.replace(/^@/, '')}` : ''}</span>}</p>
                          {u.titulo && <p className="font-medium">{u.titulo}</p>}
                          {u.gancho && <p><b>Gancho:</b> {u.gancho}</p>}
                          {u.desarrollo && <p className="text-text-muted">{u.desarrollo}</p>}
                          {u.cierre && <p><b>Cierre:</b> {u.cierre}</p>}
                          {accion && tipo !== 'estilo' && <button type="button" onClick={() => accion(tema)} className="mt-auto inline-flex w-fit items-center gap-1 rounded-md bg-accent px-2 py-1 text-[10px] text-white"><Wand2 size={11} /> {tipo === 'carrusel' ? 'Pedir este carrusel' : tipo === 'historia' ? 'Pedir como reel vertical para historia' : 'Pedir este reel'}</button>}
                        </div>)
                    })}</div>
                  </Seccion>)}
                <p className="text-right text-[10px] text-text-muted">Analizada {a.hecho_at ? new Date(a.hecho_at).toLocaleString('es-EC') : ''} · <button type="button" disabled={pidiendo} onClick={analizar} className="underline">volver a analizar</button></p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
