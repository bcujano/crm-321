'use client'

// Reels del Estudio (tema libre): lista de lo pedido, con su estado, vista del video y las acciones. Se refresca solo mientras hay algo en proceso.
import { useCallback, useEffect, useState } from 'react'
import { Download, Loader2, RotateCcw, Send, XCircle } from 'lucide-react'
import { accionContenidoIA, fetchContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import Ayuda from '@/components/Ayuda'
import type { PiezaContenido } from '@/types'
import { ESTADOS, esVideo } from '@/app/marketing-ia/constantes'
import { SemaforoReel } from './SemaforoReel'
import { EtiquetasContenido } from './EtiquetasContenido'
import { FichaPieza } from './FichaPieza'
import type { Semaforo } from '@/lib/semaforo-viral'
import type { DatosClip } from '@/lib/marketing/clipping'
import { textoPuntaje } from './CriteriosClip'
import { ChipViral, useResumenViral } from '../viralidad/ChipViral'
import { BotonDescargar } from '@/components/marketing/BotonDescargar'
import { mediosDePieza } from '@/lib/descarga'
import { codigoPieza } from '@/lib/marketing/cola'

const EN_PROCESO = ['por_generar', 'generando']
interface CuentaIG { ig_id: string; usuario: string; nombre: string; seguidores: number | null; pagina_id: string; pagina_nombre: string; es_la_de_siempre: boolean; con_ficha?: boolean }
const campo = 'w-full rounded-md border border-border px-1.5 py-1 text-[11px] bg-white'
// El id de Instagram de un reel publicado (no la historia que sale con él)
// Costos guardados por el estudio: un campo puede faltar (p. ej. los clips 2…N guardan solo el total y una nota): nunca debe tumbar la lista
const usd3 = (v: unknown) => (Number(v) || 0).toFixed(3).replace('.', ',')
const idIG = (p: PiezaContenido) => ((p as unknown as { resultado?: { media_id?: string; platform?: string; tipo?: string }[] }).resultado || []).find((r) => r.platform === 'instagram' && r.media_id && r.tipo !== 'story')?.media_id

// `origenes`: qué piezas muestra la lista. Animaciones: reels de tema libre; Clipping: el pedido y sus clips; Yapping: las tomas editadas.
export function ReelsPanel({ refresco, enviando = [], origenes = ['tema'], vacio }: { refresco: number; enviando?: string[]; origenes?: string[]; vacio?: string }) {
  const [piezas, setPiezas] = useState<PiezaContenido[]>([])
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState('')
  const [cuentas, setCuentas] = useState<CuentaIG[]>([])
  const [entregables, setEntregables] = useState<{ id: string; nombre: string; url: string }[]>([])
  const [errorCuentas, setErrorCuentas] = useState('')
  const [carruseles, setCarruseles] = useState<Record<string, string>>({})   // reel → estado de su carrusel hermano (2026-10-28)
  const [semaforos, setSemaforos] = useState<Record<string, Semaforo | { error: string }>>({})
  const [ficha, setFicha] = useState('')   // pieza cuya ficha está abierta (trazabilidad, 2026-10-30)
  const [eleccion, setEleccion] = useState<Record<string, { cuenta: string; cuando: string; fecha: string; facebook: boolean; colaboradores: string; palabra: string; respuesta: string; dm: string; entregable: string }>>({})

  const cargar = useCallback(async () => {
    try {
      const d = await fetchContenidoIA(new Date(Date.now() - 45 * 86400e3).toISOString(), new Date(Date.now() + 30 * 86400e3).toISOString())
      const todas = [...(d.piezas || []), ...(d.por_aprobar || []), ...(d.en_proceso || [])] as PiezaContenido[]
      const unicas = new Map(todas.map((p) => [p.id, p]))
      setCarruseles(Object.fromEntries([...unicas.values()].filter((p) => p.tipo === 'carrusel' && (p.parametros as { reel_de?: string } | undefined)?.reel_de && p.estado !== 'cancelado')
        .map((p) => [(p.parametros as { reel_de: string }).reel_de, p.estado])))
      // Reels de tema libre, pedidos de clips de un video largo («largo») y cada clip que sale de ellos («clip»)
      setPiezas([...unicas.values()].filter((p) => origenes.includes(String(p.parametros?.origen)) && p.tipo !== 'carrusel').sort((a, b) => String(b.created_at || b.fecha_programada).localeCompare(String(a.created_at || a.fecha_programada))))
    } catch (e) { toast.error((e as Error).message) }
    setCargando(false)
  }, [origenes.join(',')])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { cargar() }, [cargar, refresco])
  const viral = useResumenViral(piezas)   // qué se espera de cada pieza antes de aprobarla (modelo de viralidad propio)
  const idsPublicados = piezas.filter((p) => p.estado === 'publicado').map(idIG).filter(Boolean).join(',')
  useEffect(() => {   // semáforo de viralidad de los reels ya publicados (una sola consulta para todos)
    if (!idsPublicados) return
    acaFetch<{ semaforos: Record<string, Semaforo | { error: string }> }>(`/api/marketing/semaforo?ids=${idsPublicados}`).then((d) => setSemaforos(d.semaforos)).catch(() => undefined)
  }, [idsPublicados])
  useEffect(() => {
    acaFetch<{ cuentas: CuentaIG[] }>('/api/marketing/cuentas-ig').then((d) => setCuentas(d.cuentas)).catch((e) => setErrorCuentas((e as Error).message))
    acaFetch<{ entregables: { id: string; nombre: string; url: string }[] }>('/api/marketing/entregables').then((d) => setEntregables(d.entregables)).catch(() => undefined)
  }, [])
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

  async function etiquetar(p: PiezaContenido, c: { etiquetas?: string[]; cuenta_ig?: string; pagina_id?: string; cuentas_extra?: string[] }) {
    setOcupado(p.id + 'etiquetar')
    try {
      await accionContenidoIA('etiquetar', { id: p.id, ...c })
      toast.success(c.etiquetas?.includes('ads') && EN_PROCESO.includes(p.estado) ? 'Marcado «ads»: se publica apenas termine'
        : c.etiquetas ? (c.etiquetas.length ? 'Etiqueta guardada' : 'Etiqueta quitada')
          : c.cuentas_extra ? (p.estado === 'publicado' ? 'Cuentas guardadas: las copias salen en la próxima vuelta del publicador' : 'Cuentas guardadas: se sube una copia a cada una cuando salga la principal') : 'Cuenta guardada')
      cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }

  const el = (id: string) => eleccion[id] || (() => {   // la palabra clave y sus textos vienen propuestos por el agente (parametros de la pieza); Byron los edita
    const pr = (piezas.find((x) => x.id === id)?.parametros || {}) as { palabra_clave?: string; respuesta_comentario?: string; mensaje_dm?: string; colaboradores?: string[]; entregable?: { id: string }; cuenta_ig?: string }
    // la cuenta etiquetada en la pieza ya viene elegida
    return { cuenta: pr.cuenta_ig || '', cuando: 'ahora', fecha: '', facebook: false, colaboradores: (pr.colaboradores || []).map((x) => '@' + x).join(', '), palabra: pr.palabra_clave || '', respuesta: pr.respuesta_comentario || '', dm: pr.mensaje_dm || '', entregable: pr.entregable?.id || '' }
  })()
  const poner = (id: string, c: Partial<ReturnType<typeof el>>) => setEleccion((x) => ({ ...x, [id]: { ...el(id), ...c } }))
  async function publicar(p: PiezaContenido) {
    const e = el(p.id)
    const cuenta = cuentas.find((c) => c.ig_id === e.cuenta)
    if (!cuenta) return toast.error('Elige la cuenta de Instagram')
    if (e.cuando === 'programar' && !e.fecha) return toast.error('Elige la fecha y la hora')
    if (e.palabra && !e.entregable) return toast.error(`Este reel pide comentar «${e.palabra}»: elige qué se le entrega a quien comente`)
    if (!confirm(`¿${e.cuando === 'ahora' ? 'Publicar ahora' : 'Programar'} este reel en @${cuenta.usuario}${e.facebook ? ' y en su página de Facebook' : ''}?`)) return
    setOcupado(p.id + 'publicar')
    try {
      await accionContenidoIA('publicar', { id: p.id, cuenta_ig: cuenta.ig_id, pagina_id: cuenta.pagina_id, facebook: e.facebook, cuando: e.cuando === 'ahora' ? 'ahora' : new Date(e.fecha).toISOString(),
        colaboradores: e.colaboradores.split(/[\s,]+/).map((x) => x.replace(/^@/, '').trim()).filter(Boolean), respuesta_comentario: e.respuesta.trim(), mensaje_dm: e.dm.trim(), entregable_id: e.entregable || undefined })
      toast.success(e.cuando === 'ahora' ? 'En camino a Instagram: sale en unos minutos' : 'Programado: sale hasta 10 minutos después de la hora elegida'); cargar()
    } catch (err) { toast.error((err as Error).message) }
    setOcupado('')
  }

  // Lo que acabas de mandar se ve en la cola desde el clic (Byron, 2026-10-27), mientras el servidor termina de crearlo
  const tarjetasEnvio = enviando.map((t, k) => (
    <div key={`envio-${k}`} className="flex flex-col gap-1.5 overflow-hidden rounded-xl border border-accent/40 bg-white p-2">
      <div className="flex aspect-[9/16] w-1/2 items-center justify-center rounded-md bg-black p-2 text-center text-[10px] text-white/70">
        <span><Loader2 className="mx-auto mb-1 animate-spin" size={16} />Entrando a la cola…</span></div>
      <p className="line-clamp-4 text-xs">{t}</p>
    </div>
  ))
  if (cargando && !enviando.length) return <p className="py-10 text-center text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={14} />Cargando reels…</p>
  if (!piezas.length && !enviando.length) return <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-muted">{vacio || 'Aún no hay reels de tema libre. Escribe un tema arriba y toca «Crear reel».'}</p>
  return (
    // Galería (Byron, 2026-11-02: «lo que se vea grande o jerárquico son las vistas previas de reel y portada»; antes: «ver 6-10 items
    // con toda la info… no quitar nada»): el reel y su portada grandes arriba; debajo estado, cuenta y tema; el resto en «Detalles y publicar»
    <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {tarjetasEnvio}
      {piezas.map((p) => {
        const est = ESTADOS[p.estado] || ESTADOS.por_generar
        const url = (p.media_urls || [])[0]
        return (
          <div key={p.id} className="flex flex-col gap-1.5 overflow-hidden rounded-xl border border-border bg-white p-2">
            <p className="flex items-center gap-1 text-[10px] text-text-muted"><span className="rounded bg-surface-alt px-1.5 py-0.5 font-mono font-semibold text-text" title="Código de la pieza: el mismo de la cola">{codigoPieza(p)}</span><Ayuda termino="codigo_pieza" /></p>
            <div className="grid grid-cols-2 gap-1.5">
              <div className="flex aspect-[9/16] w-full items-center justify-center overflow-hidden rounded-md bg-black">
                {url && esVideo(url)
                  ? <video src={url} controls playsInline preload="metadata" className="h-full w-full object-contain" />
                  : url && p.tipo === 'story' ? <img src={url} alt="" loading="lazy" className="h-full w-full object-contain" />   // historia de imagen fija (2026-11-17)
                  : <div className="p-2 text-center text-[10px] text-white/70">{EN_PROCESO.includes(p.estado) ? <><Loader2 className="mx-auto mb-1 animate-spin" size={16} />{p.estado === 'generando' ? 'Dibujando el reel… tarda unos minutos' : 'En cola. Empieza en cuanto el motor lo tome'}</> : 'Sin video todavía'}</div>}
              </div>
              {(() => {   // Portadas del reel (2026-10-26): dos dibujadas desde cero; Byron elige cuál sube con el reel
                const pq = p as unknown as { id: string; parametros?: { portada_url?: string }; generacion?: { estudio?: { portadas?: { tipo: string; url: string }[] } } }
                const ps = pq.generacion?.estudio?.portadas || []
                if (!ps.length && url && p.tipo === 'story' && !esVideo(url)) return <div className="flex aspect-[9/16] w-full items-center justify-center rounded-md bg-surface-alt p-2 text-center text-[10px] text-text-muted">Historia de imagen fija: no lleva portada</div>
                if (!ps.length) return <div className="flex aspect-[9/16] w-full items-center justify-center rounded-md bg-surface-alt text-center text-[10px] text-text-muted">Sin portada todavía</div>
                const elegida = pq.parametros?.portada_url
                const grande = ps.find((x) => x.url === elegida) || ps[0]
                return (
                  <div className="flex flex-col gap-1">
                    <img src={grande.url} alt="" loading="lazy" className="aspect-[9/16] w-full rounded-md bg-black object-cover" />
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      <span className="text-text-muted">Portada <Ayuda termino="fotos_portada" /></span>
                      {ps.map((x) => (
                        <button key={x.url} type="button" onClick={async () => { try { await accionContenidoIA('elegir_portada', { id: pq.id, url: x.url }); toast.success('Portada elegida'); cargar() } catch (e) { toast.error((e as Error).message) } }}
                          className={`rounded-full border px-1.5 py-0.5 ${x.url === grande.url ? 'border-accent bg-accent/10 text-accent' : 'border-border'}`}>
                          {x.tipo === 'foto' ? 'Con tu foto' : 'Del estilo'}{elegida === x.url ? ' · elegida' : ''}</button>
                      ))}
                    </div>
                  </div>
                )
              })()}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <span className={`w-fit rounded-full border px-2 py-0.5 text-[11px] ${est.chip}`}>{est.label}</span>
              <BotonDescargar urls={mediosDePieza(p as never)} nombre={String(p.parametros?.tema || p.propiedad_nombre || 'reel')} />
              <EtiquetasContenido etiquetas={(p.parametros as { etiquetas?: string[] } | undefined)?.etiquetas || []} cuenta={p.parametros?.cuenta_ig || ''}
                cuentas={cuentas} extras={(p.parametros as { cuentas_extra?: string[] } | undefined)?.cuentas_extra || []} deshabilitado={ocupado === p.id + 'etiquetar'} alCambiar={(c) => etiquetar(p, c)} />
              {(() => {
                const copias = (p.parametros as { copias?: { ig_id: string; nombre?: string; estado: string; motivo?: string }[] } | undefined)?.copias || []
                return copias.length ? (
                  <ul className="text-[10px] text-text-muted">
                    {copias.map((c) => <li key={c.ig_id} className={c.estado === 'omitida' ? 'text-amber-700' : ''}>
                      @{cuentas.find((x) => x.ig_id === c.ig_id)?.usuario || c.ig_id}: {c.estado === 'creada' ? 'copia en cola' : `omitida · ${c.motivo || ''}`}</li>)}
                  </ul>
                ) : null
              })()}
              {p.estado === 'publicado' && idIG(p) && <SemaforoReel s={semaforos[idIG(p)!]} />}
              {(() => { const s = (p.parametros as { serie?: { nombre?: string; parte?: number; total?: number } } | undefined)?.serie; return s?.total && s.total > 1 ? <span className="mb-0.5 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">{s.nombre ? `${s.nombre} · ` : ''}Parte {s.parte}/{s.total}</span> : null })()}
              {(() => {   // clips de un video largo: el pedido dice cuántos salen; cada clip, cuántos criterios cumple (CriteriosClip)
                const pc = p.parametros as { origen?: string; clips?: number; palabra_clave?: string; clip?: DatosClip } | undefined
                if (pc?.origen === 'largo') return <span className="mb-0.5 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">Video largo → {pc.clips} clips · {pc.palabra_clave} <Ayuda termino="clipping" /></span>
                if (pc?.origen === 'clip' && pc.clip) return <span className="mb-0.5 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">Clip {pc.clip.numero} de {pc.clip.total} · {textoPuntaje(pc.clip)} <Ayuda termino="criterios_clip" /></span>
                return null
              })()}
              <ChipViral texto={viral[p.id]} />
              <TemaReel texto={String(p.parametros?.tema || p.propiedad_nombre || '')} />
              <button type="button" onClick={() => setFicha(p.id)} className="w-fit text-[11px] font-medium text-accent hover:underline">Ver ficha completa →</button>
              {carruseles[p.id] && <a href="/marketing/carruseles" className="w-fit rounded-full border border-accent/40 bg-accent/5 px-2 py-0.5 text-[11px] text-accent hover:underline">Su carrusel: {(ESTADOS[carruseles[p.id] as keyof typeof ESTADOS] || ESTADOS.por_generar).label.toLowerCase()} · ver vista previa →</a>}
              {p.caption && <p className="line-clamp-2 whitespace-pre-line text-[11px] text-text-muted">{p.caption}</p>}
            </div>
            <details className="rounded-md border border-border px-2 py-1 text-[11px]">
              <summary className="cursor-pointer font-medium text-text-muted">{['por_aprobar', 'pendiente'].includes(p.estado) && url ? 'Detalles y publicar' : 'Detalles'}</summary>
              <div className="grid gap-1.5 pt-1.5">
              {(() => {
                const g =(p as unknown as { generacion?: { costos?: { ia_usd: number; render_usd_estimado: number; total_usd: number; proveedores_texto?: string[]; voz_segundos?: number; nota?: string }; estudio?: { segundos?: number; escenas?: number } } }).generacion
                if (!g?.costos) return null
                return <p className="rounded-md bg-surface-alt px-2 py-1 text-[11px] text-text-muted">Costo real: <b>US$ {usd3(g.costos.total_usd)}</b> (IA {usd3(g.costos.ia_usd)} + render {usd3(g.costos.render_usd_estimado)}){g.costos.nota ? ` · ${g.costos.nota}` : ''}{g.estudio?.segundos ? ` · ${Math.round(g.estudio.segundos)} s${g.estudio.escenas ? ` · ${g.estudio.escenas} escenas` : ''}` : ''}{g.costos.proveedores_texto?.length ? ` · texto: ${g.costos.proveedores_texto.join(' + ')}` : ''}</p>
              })()}
              {(() => {
                type Esc = { plantilla?: string; habla?: string; personaje?: string; voz?: string; titulo?: string; texto?: string; sfx?: { n: string; t?: number }[]; ambiente?: string }
                const guion = (p as unknown as { generacion?: { estudio?: { guion?: { personajes?: { id: string; nombre?: string }[]; escenas?: Esc[] } } } }).generacion?.estudio?.guion
                if (!guion?.escenas?.length) return null
                const nombre = (id?: string) => guion.personajes?.find((x) => x.id === id)?.nombre || id || ''
                return (
                  <details className="rounded-md border border-border bg-white text-[11px]">
                    <summary className="cursor-pointer px-2 py-1 font-medium text-text-muted">Ver guion ({guion.escenas.length} escenas) <Ayuda termino="guion_reel" /></summary>
                    <div className="max-h-64 overflow-y-auto border-t border-border px-2 py-1.5">
                      {guion.personajes?.length ? <p className="mb-1 text-text-muted">Personajes: {guion.personajes.map((x) => x.nombre || x.id).join(', ')}</p> : <p className="mb-1 text-amber-700">Este reel no tiene personajes: solo texto e iconos.</p>}
                      <ol className="space-y-1">
                        {guion.escenas.map((e, i) => (
                          <li key={i} className="leading-snug"><b>{i + 1}.</b> <span className="text-text-muted">{e.plantilla}{e.ambiente ? ` · ${e.ambiente}` : ''}</span>{' '}
                            {(e.habla || e.personaje) && <b>{nombre(e.habla || e.personaje)}: </b>}«{e.voz || e.titulo || e.texto || '—'}»
                            {e.sfx?.length ? <span className="text-text-muted"> · sonido: {e.sfx.map((x) => x.n).join(', ')}</span> : null}</li>
                        ))}
                      </ol>
                    </div>
                  </details>
                )
              })()}
              {(() => {
                type Lado = { url?: string | null; hoja?: string; segundos?: number; version?: string; subtitulos?: number; reparaciones?: number; error?: string }
                const est = (p as unknown as { generacion?: { estudio?: { hoja?: string; version?: string; comparacion?: { hyperframes?: Lado; remotion?: Lado } } } }).generacion?.estudio
                const c = est?.comparacion
                if (!c) return est?.hoja ? <a href={est.hoja} target="_blank" rel="noreferrer" className="text-[11px] text-accent underline">Ver fotogramas del reel</a> : null
                const lado = (n: string, l?: Lado) => (
                  <div className="grid gap-1">
                    <p className="text-[11px] font-medium">{n}{l?.version ? ` · ${l.version}` : ''}</p>
                    {l?.url ? <video src={l.url} controls playsInline preload="metadata" className="aspect-[9/16] max-h-48 w-full rounded bg-black object-contain" /> : <p className="rounded bg-red-50 p-2 text-[11px] text-red-700">{l?.error || 'Sin video'}</p>}
                    {l?.hoja && <a href={l.hoja} target="_blank" rel="noreferrer" className="text-[11px] text-accent underline">Fotogramas</a>}
                    {l?.segundos != null && <p className="text-[10px] text-text-muted">{l.segundos} s · {l.subtitulos ?? 0} palabras subtituladas{l.reparaciones ? ` · ${l.reparaciones} corrección(es) tras el check` : ''}</p>}
                  </div>
                )
                return (
                  <div className="rounded-md border border-border p-2">
                    <p className="mb-1 text-[11px] font-medium text-text-muted">Comparación con el mismo guion <Ayuda termino="comparar_motores" /></p>
                    <div className="grid grid-cols-2 gap-2">{lado('HyperFrames', c.hyperframes)}{lado('Remotion', c.remotion)}</div>
                  </div>
                )
              })()}
              {(() => {
                const e = (p as unknown as { generacion?: { estudio?: { aviso_motor?: string; avisos_catalogo?: string[]; motor_imagen?: string; version?: string } } }).generacion?.estudio
                const av = [e?.aviso_motor, ...(e?.avisos_catalogo || [])].filter(Boolean)
                return (
                  <>
                    {e?.motor_imagen && <p className="text-[10px] text-text-muted">Dibujado con {e.motor_imagen === 'hyperframes' ? 'HyperFrames' : e.motor_imagen === 'remotion' ? 'Remotion' : 'el motor clásico'}{e.version === 'plantillas' ? ' (modo plantillas)' : ''}</p>}
                    {av.length > 0 && <p className="rounded-md bg-amber-50 p-2 text-[11px] text-amber-800">{av.join(' · ')}</p>}
                  </>
                )
              })()}
              {EN_PROCESO.includes(p.estado) && (() => {
                const pr = (p as unknown as { generacion?: { progreso?: string; progreso_at?: string } }).generacion
                const desde = pr?.progreso_at ? Math.max(0, Math.round((Date.now() - new Date(pr.progreso_at).getTime()) / 60000)) : null
                return <p className="rounded-md bg-blue-50 p-2 text-[11px] text-blue-800">{p.estado === 'generando' && pr?.progreso ? `Ahora: ${pr.progreso}` : p.estado === 'generando' ? 'Generando…' : (p.parametros as { ejecutor?: string } | undefined)?.ejecutor === 'nube' ? 'En cola: empieza en cuanto GitHub lo tome' : p.parametros?.origen === 'largo' ? 'En cola en tu PC: los clips se hacen cuando el motor de clipping esté instalado y termine lo que esté haciendo' : p.parametros?.origen === 'yapping' ? 'En cola en tu PC: la toma se edita cuando termine lo que esté haciendo' : 'En cola en tu PC: empieza cuando termine el reel que se está haciendo'}{p.estado === 'generando' && desde != null && desde > 0 ? ` · hace ${desde} min` : ''}</p>
              })()}
              {(() => {
                const v = (p as unknown as { generacion?: { costos?: { voces_por_proveedor?: Record<string, number> } } }).generacion?.costos?.voces_por_proveedor
                if (!v || !v.openai) return null
                return <p className="rounded-md bg-amber-50 p-2 text-[11px] text-amber-800">Voz: {v.gemini || 0} frases con Google y {v.openai} con la voz de respaldo (OpenAI, más robótica) porque Google limitó la cuenta. «Regenerar» en unos minutos suele resolverlo.</p>
              })()}
              {(() => {
                const c = (p as unknown as { generacion?: { costos?: { pasos_s?: { paso: string; s: number }[] } } }).generacion?.costos
                if (!c?.pasos_s?.length) return null
                const total = c.pasos_s.reduce((a, x) => a + x.s, 0)
                return (
                  <details className="rounded-md border border-border bg-white text-[11px]">
                    <summary className="cursor-pointer px-2 py-1 text-text-muted">Tiempo de generación: {Math.round(total / 6) / 10} min — ver dónde se fue</summary>
                    <ul className="border-t border-border px-2 py-1.5">{c.pasos_s.map((x) => <li key={x.paso}>{x.paso}: <b>{x.s < 90 ? `${Math.round(x.s)} s` : `${(x.s / 60).toFixed(1).replace('.', ',')} min`}</b></li>)}</ul>
                  </details>
                )
              })()}
              {(() => {
                const e = (p as unknown as { generacion?: { estudio?: { version?: string; ejecutor?: string; intentos?: { ejecutor: string; error?: string; segundos?: number }[]; notas?: string } } }).generacion?.estudio
                if (e?.version !== 'agente') return null
                const nombres: Record<string, string> = { claude_max: 'tu PC (Claude Code, plan Max)', claude_api: 'la nube (Claude por API)', codex: 'la nube (OpenAI Codex)' }
                const fallidos = (e.intentos || []).filter((i) => i.error)
                return (
                  <div className="grid gap-1 text-[11px]">
                    <p className="text-text-muted">Hecho por <b className="text-text">{nombres[e.ejecutor || ''] || e.ejecutor}</b> con la skill completa.</p>
                    {fallidos.length > 0 && <p className="rounded-md bg-amber-50 p-2 text-amber-800">Antes falló: {fallidos.map((i) => `${nombres[i.ejecutor] || i.ejecutor} (${i.error})`).join(' · ')}</p>}
                    {e.notas && <details><summary className="cursor-pointer text-text-muted">Notas del agente</summary><p className="whitespace-pre-line rounded-md bg-surface-alt p-2 text-text-muted">{e.notas.slice(0, 2000)}</p></details>}
                  </div>
                )
              })()}
              {p.estado === 'error_generacion' && <p className="rounded-md bg-red-50 p-2 text-[11px] text-red-700">{p.error_mensaje || 'No se pudo generar.'}</p>}
              {['por_aprobar', 'pendiente'].includes(p.estado) && url && (
                <div className="grid gap-1.5 rounded-lg border border-border bg-surface-alt/50 p-2">
                  <p className="text-[11px] font-medium text-text-muted">{p.estado === 'pendiente' ? `Programado para ${new Date(p.fecha_programada).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' })}${p.parametros?.cuenta_ig ? ' · ' + (cuentas.find((c) => c.ig_id === p.parametros?.cuenta_ig)?.usuario ? '@' + cuentas.find((c) => c.ig_id === p.parametros?.cuenta_ig)?.usuario : 'cuenta elegida') : ''}` : 'Publicar en Instagram'}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                  <select className={campo} value={el(p.id).cuenta} onChange={(e) => poner(p.id, { cuenta: e.target.value })}>
                    <option value="">{errorCuentas ? 'No se pudieron leer las cuentas' : 'Elige la cuenta…'}</option>
                    {cuentas.map((c) => <option key={c.ig_id} value={c.ig_id}>@{c.usuario} · {c.nombre}{c.seguidores != null ? ` · ${c.seguidores.toLocaleString('es-EC')} seg.` : ''}</option>)}
                  </select>
                    <select className={campo} value={el(p.id).cuando} onChange={(e) => poner(p.id, { cuando: e.target.value })}><option value="ahora">Publicar ahora</option><option value="programar">Programar…</option></select>
                    {el(p.id).cuando === 'programar' && <input type="datetime-local" className={`${campo} col-span-2`} value={el(p.id).fecha} onChange={(e) => poner(p.id, { fecha: e.target.value })} />}
                  </div>
                  {errorCuentas && <p className="text-[11px] text-red-700">{errorCuentas}</p>}
                  <label className="flex items-center gap-2 text-[11px] text-text-muted"><input type="checkbox" checked={el(p.id).facebook} onChange={(e) => poner(p.id, { facebook: e.target.checked })} /> También en la página de Facebook de esa cuenta</label>
                  {el(p.id).cuando === 'programar' && <p className="text-[10px] text-text-muted">El publicador revisa la cola cada 10 minutos: el reel sale hasta 10 minutos después de la hora elegida.</p>}
                  <label className="block text-[11px] text-text-muted">Colaboradores (hasta 3 cuentas de Instagram) <Ayuda termino="colaboradores_reel" />
                    <input className={campo} value={el(p.id).colaboradores} onChange={(e) => poner(p.id, { colaboradores: e.target.value })} placeholder="@otra_cuenta, @cuenta_de_un_aliado" /></label>
                  <details className="rounded-md border border-border px-2 py-1">
                    <summary className="cursor-pointer text-[11px] font-medium text-text-muted">Palabra clave del reel (comenta «…» y te envío…) <Ayuda termino="palabra_clave_reel" /></summary>
                    <div className="mt-2 grid gap-1.5">
                      <p className="text-[11px]">Palabra que dice el reel: <b>{el(p.id).palabra || 'el sistema la lee del texto del reel al publicarlo'}</b></p>
                      <label className="block text-[11px] text-text-muted">Qué recibe quien comente (solo cosas que existen) <Ayuda termino="entregable_reel" />
                        <select className={campo} value={el(p.id).entregable} onChange={(e) => poner(p.id, { entregable: e.target.value })}>
                          <option value="">Elige el entregable…</option>
                          {entregables.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                        </select></label>
                      {(() => { const x = entregables.find((y) => y.id === el(p.id).entregable); return x ? <a href={x.url} target="_blank" rel="noreferrer" className="break-all text-[10px] text-accent underline">{x.url}</a> : null })()}
                      <textarea className={campo} rows={2} value={el(p.id).respuesta} onChange={(e) => poner(p.id, { respuesta: e.target.value })} placeholder="Respuesta pública al comentario (ej.: ¡Listo! Te escribí por mensaje directo 📩)" />
                      <textarea className={campo} rows={3} value={el(p.id).dm} onChange={(e) => poner(p.id, { dm: e.target.value })} placeholder="Lo que se envía por mensaje directo (texto y enlace: tu cálculo, la guía, el WhatsApp…)" />
                      <p className="text-[10px] text-text-muted">Cuando alguien comente esa palabra, el agente de Instagram le responde el comentario con el primer texto y le manda el segundo por mensaje directo. Tú apruebas estos textos al publicar.</p>
                    </div>
                  </details>
                  <button onClick={() => publicar(p)} disabled={!!ocupado} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">{ocupado === p.id + 'publicar' ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />} {p.estado === 'pendiente' ? 'Cambiar cuenta o fecha' : 'Publicar'}</button>
                </div>
              )}
              </div>
            </details>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                {['por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && <button onClick={() => accion(p.id, 'regenerar')} disabled={!!ocupado} className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 hover:border-accent disabled:opacity-50"><RotateCcw size={13} /> Rehacer</button>}
                {url && <a href={url} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 hover:border-accent"><Download size={13} /> Descargar</a>}
                {['por_generar', 'por_aprobar', 'error_generacion', 'pendiente'].includes(p.estado) && <button onClick={() => accion(p.id, 'cancelar')} disabled={!!ocupado} className="ml-auto inline-flex items-center gap-1 text-red-600 disabled:opacity-50" aria-label="Cancelar"><XCircle size={14} /></button>}
            </div>
          </div>
        )
      })}
      {ficha && <FichaPieza id={ficha} cerrar={() => setFicha('')} />}
    </div>
  )
}

// El pedido del reel: corto a la vista, completo con «ver todo» (los pedidos largos tapaban la tarjeta)
function TemaReel({ texto }: { texto: string }) {
  const [todo, setTodo] = useState(false)
  const largo = texto.length > 160
  return (
    <div>
      <p className={`text-xs font-medium leading-snug ${largo && !todo ? 'line-clamp-3' : ''}`}>{texto}</p>
      {largo && <button type="button" onClick={() => setTodo((x) => !x)} className="mt-0.5 text-[11px] text-accent hover:underline">{todo ? 'ver menos' : 'ver todo'}</button>}
    </div>
  )
}
