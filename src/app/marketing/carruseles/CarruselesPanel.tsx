'use client'

// Lista de la Fábrica de carruseles (2026-10-28): lo pedido, en qué va, vista deslizable lámina por lámina, textos (caption, alternativos,
// palabra clave) y las tres acciones de Byron: Aprobar (publicar o programar), Rehacer con indicaciones y Cancelar. Se refresca sola
// mientras hay algo en proceso. Publicar es siempre su clic (post-pro/schedule publica el carrusel en Instagram y Facebook).
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Loader2, RotateCcw, Send, XCircle } from 'lucide-react'
import { accionContenidoIA, fetchContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import type { PiezaContenido } from '@/types'
import { ESTADOS } from '@/app/marketing-ia/constantes'
import { SemaforoReel } from '../animaciones/SemaforoReel'
import { EtiquetasContenido } from '../animaciones/EtiquetasContenido'
import { FichaPieza } from '../animaciones/FichaPieza'
import type { Semaforo } from '@/lib/semaforo-viral'
import { lecturasCarrusel } from '@/lib/lecturas-carrusel'
import { ChipViral, useResumenViral } from '../viralidad/ChipViral'
import { BotonDescargar } from '@/components/marketing/BotonDescargar'

const EN_PROCESO = ['por_generar', 'generando']
interface CuentaIG { ig_id: string; usuario: string; nombre: string; seguidores: number | null; pagina_id: string }
interface Entregable { id: string; nombre: string; url: string }
type Par = { tema?: string; formato?: string; alt_textos?: string[]; palabra_clave?: string; respuesta_comentario?: string; mensaje_dm?: string; entregable?: { id: string }; cuenta_nombre?: string; estilo?: string; rehacer_indicaciones?: string; cuenta_ig?: string; reel_de?: string; ejemplo_de_estilo?: boolean; colaboradores?: string[]; personas_etiquetadas?: Etiqueta[]; etiquetas?: string[] }
type Est = { forma?: string; por_que?: string; laminas?: number; hoja?: string; notas?: string; guion?: string; revision?: { avisos?: string[] }; intentos?: { error?: string }[] }
const campo = 'w-full rounded-lg border border-border px-2 py-1.5 text-xs bg-white'
const par = (p: PiezaContenido) => (p.parametros || {}) as Par
const est = (p: PiezaContenido) => ((p as unknown as { generacion?: { estudio?: Est; progreso?: string; progreso_at?: string } }).generacion || {})
const idIG = (p: PiezaContenido) => ((p as unknown as { resultado?: { media_id?: string; platform?: string }[] }).resultado || []).find((r) => r.platform === 'instagram' && r.media_id)?.media_id
const FORMAS: Record<string, string> = { historia: 'Historia lámina a lámina', antes_despues: 'Antes y después', caso: 'Caso', mito: 'Mito desmontado', comparacion: 'Comparación', demostracion: 'Demostración', dato: 'Dato que sorprende', conversacion: 'Conversación', pov: 'POV', tutorial: 'Tutorial', lista: 'Lista', otra: 'Otra' }

type Etiqueta = { usuario: string; lamina: number; x: number; y: number }

/** Etiquetar personas (2026-10-30): eliges la lámina, escribes la cuenta y tocas la imagen donde va la etiqueta (Instagram: user_tags). */
function Etiquetar({ urls, etiquetas, cambiar }: { urls: string[]; etiquetas: Etiqueta[]; cambiar: (e: Etiqueta[]) => void }) {
  const [lamina, setLamina] = useState(0)
  const [usuario, setUsuario] = useState('')
  const valida = /^[a-z0-9._]{1,30}$/.test(usuario.replace(/^@/, '').trim().toLowerCase())
  function poner(ev: React.MouseEvent<HTMLDivElement>) {
    if (!valida) return toast.error('Escribe primero la cuenta (@usuario) y luego toca la lámina donde va')
    const r = ev.currentTarget.getBoundingClientRect()
    const x = Math.round(((ev.clientX - r.left) / r.width) * 100) / 100, y = Math.round(((ev.clientY - r.top) / r.height) * 100) / 100
    cambiar([...etiquetas, { usuario: usuario.replace(/^@/, '').trim().toLowerCase(), lamina, x, y }].slice(0, 20)); setUsuario('')
  }
  return (
    <details className="rounded-md border border-border p-2">
      <summary className="cursor-pointer text-[11px] font-medium text-text-muted">Etiquetar personas{etiquetas.length ? ` · ${etiquetas.length}` : ''} <Ayuda termino="etiquetar_carrusel" /></summary>
      <div className="mt-2 grid gap-1.5">
        <div className="flex gap-1 overflow-x-auto">{urls.map((u, i) => (
          <button key={u} type="button" onClick={() => setLamina(i)} className={`flex-none overflow-hidden rounded border-2 ${i === lamina ? 'border-accent' : 'border-transparent'}`}>
            <img src={u} alt={`Lámina ${i + 1}`} className="h-12 w-auto" /></button>))}</div>
        <input className={campo} value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="@cuenta a etiquetar, luego toca la lámina" />
        <div onClick={poner} className={`relative cursor-crosshair overflow-hidden rounded ${valida ? 'ring-2 ring-accent/50' : ''}`}>
          <img src={urls[lamina]} alt="" className="w-full" />
          {etiquetas.filter((e) => e.lamina === lamina).map((e, i) => (
            <span key={i} style={{ left: `${e.x * 100}%`, top: `${e.y * 100}%` }} className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-white">@{e.usuario}</span>))}
        </div>
        {etiquetas.length > 0 && <ul className="grid gap-0.5 text-[11px]">{etiquetas.map((e, i) => (
          <li key={i} className="flex items-center gap-2">Lámina {e.lamina + 1}: @{e.usuario}
            <button type="button" onClick={() => cambiar(etiquetas.filter((_, j) => j !== i))} className="text-red-600">quitar</button></li>))}</ul>}
        <p className="text-[10px] text-text-muted">A quien etiquetes le llega un aviso de Instagram. Solo cuentas que existan; si una no existe, Instagram no publica el carrusel.</p>
      </div>
    </details>
  )
}

/** Las láminas en fila, se deslizan como en Instagram (con el dedo o con las flechas). */
function Deslizable({ urls, formato, alts }: { urls: string[]; formato?: string; alts: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(0)
  const ir = (n: number) => { const el = ref.current; if (!el) return; const i = Math.max(0, Math.min(urls.length - 1, n)); el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' }); setK(i) }
  return (
    <div className="relative bg-black">
      <div ref={ref} onScroll={(e) => setK(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className={`flex snap-x snap-mandatory overflow-x-auto ${formato === '1:1' ? 'aspect-square' : 'aspect-[4/5]'}`} style={{ scrollbarWidth: 'none' }}>
        {urls.map((u, i) => <img key={u} src={u} alt={alts[i] || `Lámina ${i + 1}`} loading="lazy" className="h-full w-full flex-none snap-center object-contain" />)}
      </div>
      {k > 0 && <button type="button" onClick={() => ir(k - 1)} aria-label="Lámina anterior" className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1 shadow"><ChevronLeft size={16} /></button>}
      {k < urls.length - 1 && <button type="button" onClick={() => ir(k + 1)} aria-label="Lámina siguiente" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1 shadow"><ChevronRight size={16} /></button>}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">{urls.map((u, i) => <span key={u} className={`h-1.5 w-1.5 rounded-full ${i === k ? 'bg-white' : 'bg-white/40'}`} />)}</div>
      <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{k + 1}/{urls.length}</span>
    </div>
  )
}

export function CarruselesPanel({ refresco, enviando = [] }: { refresco: number; enviando?: string[] }) {
  const [piezas, setPiezas] = useState<PiezaContenido[]>([])
  const viral = useResumenViral(piezas)   // qué se espera de cada carrusel antes de aprobarlo (modelo de viralidad propio)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState('')
  const [cuentas, setCuentas] = useState<CuentaIG[]>([])
  const [entregables, setEntregables] = useState<Entregable[]>([])
  const [semaforos, setSemaforos] = useState<Record<string, Semaforo | { error: string }>>({})
  const [rehacer, setRehacer] = useState<Record<string, string>>({})
  const [ficha, setFicha] = useState('')   // pieza cuya ficha está abierta (trazabilidad, 2026-10-30)
  const [eleccion, setEleccion] = useState<Record<string, { cuenta: string; cuando: string; fecha: string; facebook: boolean; respuesta: string; dm: string; entregable: string; caption: string; colaboradores: string; personas: Etiqueta[] }>>({})

  const cargar = useCallback(async () => {
    try {
      const d = await fetchContenidoIA(new Date(Date.now() - 60 * 86400e3).toISOString(), new Date(Date.now() + 30 * 86400e3).toISOString())
      const todas = [...(d.piezas || []), ...(d.por_aprobar || []), ...(d.en_proceso || [])] as PiezaContenido[]
      const unicas = new Map(todas.map((p) => [p.id, p]))
      setPiezas([...unicas.values()].filter((p) => p.tipo === 'carrusel' && p.parametros?.origen === 'tema')
        .sort((a, b) => String(b.created_at || b.fecha_programada).localeCompare(String(a.created_at || a.fecha_programada))))
    } catch (e) { toast.error((e as Error).message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar, refresco])
  useEffect(() => {
    acaFetch<{ cuentas: CuentaIG[] }>('/api/marketing/cuentas-ig').then((d) => setCuentas(d.cuentas)).catch(() => undefined)
    acaFetch<{ entregables: Entregable[] }>('/api/marketing/entregables').then((d) => setEntregables(d.entregables)).catch(() => undefined)
  }, [])
  useEffect(() => {
    if (!piezas.some((p) => EN_PROCESO.includes(p.estado))) return
    const t = setInterval(cargar, 20000)
    return () => clearInterval(t)
  }, [piezas, cargar])
  const ids = piezas.filter((p) => p.estado === 'publicado').map(idIG).filter(Boolean).join(',')
  useEffect(() => {
    if (!ids) return
    acaFetch<{ semaforos: Record<string, Semaforo | { error: string }> }>(`/api/marketing/semaforo?tipo=carrusel&ids=${ids}`).then((d) => setSemaforos(d.semaforos)).catch(() => undefined)
  }, [ids])

  const el = (p: PiezaContenido) => eleccion[p.id] || { cuenta: par(p).cuenta_ig || '', cuando: 'ahora', fecha: '', facebook: false, respuesta: par(p).respuesta_comentario || '', dm: par(p).mensaje_dm || '', entregable: par(p).entregable?.id || '', caption: p.caption || '',
    colaboradores: (par(p).colaboradores || []).map((x) => '@' + x).join(', '), personas: par(p).personas_etiquetadas || [] }
  const poner = (p: PiezaContenido, c: Partial<ReturnType<typeof el>>) => setEleccion((x) => ({ ...x, [p.id]: { ...el(p), ...c } }))

  async function etiquetar(p: PiezaContenido, c: { etiquetas?: string[]; cuenta_ig?: string; pagina_id?: string }) {
    setOcupado(p.id + 'etiquetar')
    try {
      await accionContenidoIA('etiquetar', { id: p.id, ...c })
      toast.success(c.etiquetas?.includes('ads') && EN_PROCESO.includes(p.estado) ? 'Marcado «ads»: se publica apenas termine'
        : c.etiquetas ? (c.etiquetas.length ? 'Etiqueta guardada' : 'Etiqueta quitada') : 'Cuenta guardada')
      if (c.cuenta_ig !== undefined) setEleccion((x) => { const y = { ...x }; delete y[p.id]; return y })   // el panel de publicar toma la cuenta nueva
      cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function accion(p: PiezaContenido, a: 'regenerar' | 'cancelar') {
    if (a === 'cancelar' && !confirm('¿Cancelar este carrusel? Deja de estar en la lista de pendientes.')) return
    setOcupado(p.id + a)
    try {
      await accionContenidoIA(a, { id: p.id, ...(a === 'regenerar' && rehacer[p.id]?.trim() ? { indicaciones: rehacer[p.id].trim() } : {}) })
      toast.success(a === 'regenerar' ? 'De vuelta a la cola con tus indicaciones' : 'Cancelado'); setRehacer((x) => ({ ...x, [p.id]: '' })); cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function aprobar(p: PiezaContenido) {
    const e = el(p)
    const cuenta = cuentas.find((c) => c.ig_id === e.cuenta)
    if (!cuenta) return toast.error('Elige la cuenta de Instagram')
    if (e.cuando === 'programar' && !e.fecha) return toast.error('Elige la fecha y la hora')
    if (par(p).palabra_clave && !e.entregable) return toast.error(`Este carrusel pide comentar «${par(p).palabra_clave}»: elige qué recibe quien comente`)
    if (!confirm(`¿${e.cuando === 'ahora' ? 'Publicar ahora' : 'Programar'} este carrusel en @${cuenta.usuario}${e.facebook ? ' y en su página de Facebook' : ''}?`)) return
    setOcupado(p.id + 'publicar')
    try {
      if (e.caption.trim() && e.caption !== p.caption) await accionContenidoIA('editar', { id: p.id, caption: e.caption })
      await accionContenidoIA('publicar', { id: p.id, cuenta_ig: cuenta.ig_id, pagina_id: cuenta.pagina_id, facebook: e.facebook, cuando: e.cuando === 'ahora' ? 'ahora' : new Date(e.fecha).toISOString(),
        respuesta_comentario: e.respuesta.trim(), mensaje_dm: e.dm.trim(), entregable_id: e.entregable || undefined,
        colaboradores: e.colaboradores.split(/[\s,]+/).map((x) => x.replace(/^@/, '').trim()).filter(Boolean), personas_etiquetadas: e.personas })
      toast.success(e.cuando === 'ahora' ? 'En camino a Instagram: sale en unos minutos' : 'Programado: sale hasta 10 minutos después de la hora elegida'); cargar()
    } catch (err) { toast.error((err as Error).message) }
    setOcupado('')
  }

  const publicados = piezas.filter((p) => p.estado === 'publicado')
  const lecturas = lecturasCarrusel(publicados.map((p) => ({ id: p.id, tema: par(p).tema || '', forma: est(p).estudio?.forma, semaforo: idIG(p) ? semaforos[idIG(p)!] : undefined })), publicados.length)

  if (cargando && !enviando.length) return <p className="py-10 text-center text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={14} />Cargando carruseles…</p>
  return (
    <div className="grid gap-4">
      {ficha && <FichaPieza id={ficha} cerrar={() => setFicha('')} />}
      <Lecturas items={lecturas} titulo="¿Qué carruseles funcionan?" />
      {!piezas.length && !enviando.length && <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-muted">Aún no hay carruseles. Escribe el tema arriba y toca «Crear carrusel».</p>}
      {/* Galería (Byron, 2026-11-02: «lo mismo con carruseles»): las láminas grandes arriba; debajo estado, cuenta y tema;
          el resto en «Detalles y publicar», sin quitar nada */}
      <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {enviando.map((t, k) => (
          <div key={`envio-${k}`} className="overflow-hidden rounded-xl border border-accent/40 bg-white">
            <div className="flex aspect-[4/5] items-center justify-center bg-black p-6 text-center text-xs text-white/70"><span><Loader2 className="mx-auto mb-2 animate-spin" size={20} />Entrando a la cola…</span></div>
            <p className="line-clamp-3 p-3 text-xs">{t}</p>
          </div>
        ))}
        {piezas.map((p) => {
          const e = est(p), s = e.estudio || {}, pr = par(p)
          const estado = ESTADOS[p.estado as keyof typeof ESTADOS] || ESTADOS.por_generar
          const urls = (p.media_urls || []).filter(Boolean)
          const listo = ['por_aprobar', 'pendiente'].includes(p.estado) && urls.length > 1
          return (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-white">
              {urls.length ? <Deslizable urls={urls} formato={pr.formato} alts={pr.alt_textos || []} /> : (
                <div className="flex aspect-[4/5] items-center justify-center bg-black p-6 text-center text-xs text-white/70">
                  {EN_PROCESO.includes(p.estado) ? <span><Loader2 className="mx-auto mb-2 animate-spin" size={20} />{p.estado === 'generando' ? `Ahora: ${e.progreso || 'armando las láminas'}` : pr.reel_de ? 'Espera a que su reel esté listo: se arma con su misma historia' : 'En cola en tu PC: empieza cuando termine lo que se está haciendo'}</span> : 'Sin láminas todavía'}
                </div>)}
              <div className="flex flex-1 flex-col gap-1.5 p-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`w-fit rounded-full border px-2 py-0.5 text-[11px] ${estado.chip}`}>{estado.label}</span>
                </div>
                <EtiquetasContenido etiquetas={pr.etiquetas || []} cuenta={pr.cuenta_ig || ''} cuentas={cuentas} deshabilitado={ocupado === p.id + 'etiquetar'} alCambiar={(c) => etiquetar(p, c)} />
                <div className="flex flex-wrap items-center gap-1.5">
                  {pr.reel_de && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] text-violet-700">Del reel del mismo tema <Ayuda termino="carrusel_del_reel" /></span>}
                  {pr.ejemplo_de_estilo && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] text-violet-700">Ejemplo de estilo</span>}
                  {pr.cuenta_nombre && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-[10px] text-text-muted">{pr.cuenta_nombre}</span>}
                  {s.forma && <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] text-accent">{FORMAS[s.forma] || s.forma} <Ayuda termino="forma_carrusel" /></span>}
                  {s.laminas ? <span className="text-[10px] text-text-muted">{s.laminas} láminas · {pr.formato || '4:5'}</span> : null}
                </div>
                {p.estado === 'publicado' && idIG(p) && <SemaforoReel s={semaforos[idIG(p)!]} de="carruseles" />}
                <ChipViral texto={viral[p.id]} />
                <p className="line-clamp-3 text-xs font-medium leading-snug">{pr.tema}</p>
                <button type="button" onClick={() => setFicha(p.id)} className="w-fit text-[11px] font-medium text-accent hover:underline">Ver ficha completa →</button>
                <BotonDescargar urls={urls} nombre={pr.tema || 'carrusel'} />
                {pr.rehacer_indicaciones && EN_PROCESO.includes(p.estado) && <p className="rounded-md bg-blue-50 p-2 text-[11px] text-blue-800">Rehaciéndose con: «{pr.rehacer_indicaciones}»</p>}
                {p.estado === 'error_generacion' && <p className="rounded-md bg-red-50 p-2 text-[11px] text-red-700">{p.error_mensaje || 'No se pudo generar.'}</p>}
                {p.caption && <p className="line-clamp-2 whitespace-pre-line text-[11px] text-text-muted">{p.caption}</p>}
                <details className="rounded-md border border-border px-2 py-1 text-[11px]">
                  <summary className="cursor-pointer font-medium text-text-muted">{listo ? 'Detalles y publicar' : 'Detalles'}</summary>
                  <div className="grid gap-1.5 pt-1.5">
                {s.por_que && <p className="text-[11px] text-text-muted">Por qué esta forma: {s.por_que}</p>}
                {urls.length > 0 && (
                  <details className="rounded-md border border-border text-[11px]">
                    <summary className="cursor-pointer px-2 py-1 font-medium text-text-muted">Textos alternativos de cada lámina <Ayuda termino="texto_alternativo" /></summary>
                    <ol className="list-decimal space-y-1 border-t border-border py-1.5 pl-6 pr-2">{(pr.alt_textos || []).map((a, i) => <li key={i}>{a}</li>)}</ol>
                  </details>)}
                {s.notas && <details className="text-[11px]"><summary className="cursor-pointer text-text-muted">Revisión del agente, lámina por lámina</summary><p className="whitespace-pre-line rounded-md bg-surface-alt p-2 text-text-muted">{s.notas.slice(0, 3000)}</p></details>}
                {listo ? (
                  <div className="grid gap-2 rounded-lg border border-border bg-surface-alt/50 p-2.5">
                    <p className="text-[11px] font-medium text-text-muted">{p.estado === 'pendiente' ? `Programado para ${new Date(p.fecha_programada).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })}` : 'Aprobar y publicar en Instagram'}</p>
                    <label className="block text-[11px] text-text-muted">Texto de la publicación <Ayuda termino="caption_carrusel" />
                      <textarea className={campo} rows={4} value={el(p).caption} onChange={(x) => poner(p, { caption: x.target.value })} /></label>
                    <select className={campo} value={el(p).cuenta} onChange={(x) => poner(p, { cuenta: x.target.value })}>
                      <option value="">Elige la cuenta…</option>
                      {cuentas.map((c) => <option key={c.ig_id} value={c.ig_id}>@{c.usuario} · {c.nombre}</option>)}
                    </select>
                    <div className="flex gap-2">
                      <select className={campo} value={el(p).cuando} onChange={(x) => poner(p, { cuando: x.target.value })}><option value="ahora">Publicar ahora</option><option value="programar">Programar…</option></select>
                      {el(p).cuando === 'programar' && <input type="datetime-local" className={campo} value={el(p).fecha} onChange={(x) => poner(p, { fecha: x.target.value })} />}
                    </div>
                    <label className="flex items-center gap-2 text-[11px] text-text-muted"><input type="checkbox" checked={el(p).facebook} onChange={(x) => poner(p, { facebook: x.target.checked })} /> También en la página de Facebook de esa cuenta</label>
                    <label className="block text-[11px] text-text-muted">Colaboradores (hasta 3 cuentas de Instagram) <Ayuda termino="colaboradores_reel" />
                      <input className={campo} value={el(p).colaboradores} onChange={(x) => poner(p, { colaboradores: x.target.value })} placeholder="@otra_cuenta, @cuenta_de_un_aliado" /></label>
                    <Etiquetar urls={urls} etiquetas={el(p).personas} cambiar={(personas) => poner(p, { personas })} />
                    {pr.palabra_clave && (
                      <details className="rounded-md border border-border p-2" open>
                        <summary className="cursor-pointer text-[11px] font-medium text-text-muted">Palabra clave: «{pr.palabra_clave}» <Ayuda termino="palabra_clave_reel" /></summary>
                        <div className="mt-2 grid gap-1.5">
                          <select className={campo} value={el(p).entregable} onChange={(x) => poner(p, { entregable: x.target.value })}>
                            <option value="">Qué recibe quien comente…</option>
                            {entregables.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                          </select>
                          <textarea className={campo} rows={2} value={el(p).respuesta} onChange={(x) => poner(p, { respuesta: x.target.value })} placeholder="Respuesta pública al comentario" />
                          <textarea className={campo} rows={3} value={el(p).dm} onChange={(x) => poner(p, { dm: x.target.value })} placeholder="Mensaje directo (el sistema agrega el enlace del entregable)" />
                        </div>
                      </details>)}
                    <button onClick={() => aprobar(p)} disabled={!!ocupado} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white disabled:opacity-50">{ocupado === p.id + 'publicar' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} {p.estado === 'pendiente' ? 'Cambiar cuenta o fecha' : 'Aprobar'}</button>
                  </div>
                ) : p.caption ? <p className="whitespace-pre-line text-xs text-text-muted">{p.caption}</p> : null}
                {['por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && (
                  <div className="grid gap-1.5">
                    <textarea className={campo} rows={2} value={rehacer[p.id] || ''} onChange={(x) => setRehacer((r) => ({ ...r, [p.id]: x.target.value }))} placeholder="Para rehacer: qué cambiar (ej.: la portada no se entiende, menos texto en la 3, otro remate)" />
                  </div>)}
                  </div>
                </details>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                  {['por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && <button onClick={() => accion(p, 'regenerar')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 hover:border-accent disabled:opacity-50"><RotateCcw size={13} /> Rehacer</button>}
                  {s.hoja && <a href={s.hoja} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 hover:border-accent"><Download size={13} /> Todas las láminas</a>}
                  {['por_generar', 'por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && <button onClick={() => accion(p, 'cancelar')} disabled={!!ocupado} className="ml-auto inline-flex items-center gap-1 text-red-600 disabled:opacity-50" aria-label="Cancelar"><XCircle size={14} /> Cancelar</button>}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
