'use client'

// Ficha de una pieza (trazabilidad, Byron 2026-10-30: «quiero trazabilidad de todo; en la cola cada pieza tiene su información, bien ordenada»).
// La misma ficha se abre desde Reels, Carruseles y el calendario. Cinco bloques en orden: qué es · quién y por qué · cómo se hizo · historial · resultado.
import { useEffect, useState } from 'react'
import { ExternalLink, Loader2, X } from 'lucide-react'
import { accionContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { ESTADOS } from '@/app/marketing-ia/constantes'
import { NOMBRE_EVENTO, type TipoEvento } from '@/lib/marketing/eventos'
import { ETIQUETAS_CONTENIDO } from '@/lib/marketing/etiquetas'
import { lecturasFicha } from '@/lib/lecturas-ficha'
import type { Semaforo } from '@/lib/semaforo-viral'
import { CriteriosClip } from './CriteriosClip'
import { PrediccionViral } from './PrediccionViral'
import { BotonDescargar } from '@/components/marketing/BotonDescargar'
import { mediosDePieza } from '@/lib/descarga'

type Json = Record<string, any>   // la pieza trae parametros/generacion libres (jsonb): se leen con cuidado campo por campo
interface Evento { tipo: TipoEvento; detalle: Json | null; actor_id: string | null; actor: string | null; created_at: string }
interface Ficha {
  pieza: Json; eventos: Evento[] | null; historial_disponible: boolean; nombres: Record<string, string>
  madre: Json | null; hijos: Json[]; serie: Json[]; regla: { nombre?: string } | null; plan: { mes?: string } | null
  publicado: { instagram: Semaforo | { error: string } | null; instagram_id: string | null; facebook: string | null }
}

const fecha = (s?: string | null) => (s ? new Date(s).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' }) : '—')
const num = (x?: number | null, d = 0) => (x == null ? '—' : x.toLocaleString('es-EC', { maximumFractionDigits: d }))
const HERRAMIENTA: Record<string, string> = { animaciones: 'Animaciones y Reels', carruseles: 'Carruseles', contenido: 'Contenido IA', plan: 'Plan del mes', publicidad: 'Publicidad' }
const OBJETIVO: Record<string, string> = { educar: 'Educar', tutorial: 'Tutorial', vender: 'Vender', promocion: 'Promoción', anuncio: 'Anuncio para pauta', captar: 'Captar contactos', autoridad: 'Autoridad', historia: 'Historia' }

function Bloque({ n, titulo, ayuda, children }: { n: number; titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-white p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] text-white">{n}</span>{titulo}{ayuda && <Ayuda termino={ayuda} />}</h3>
      {children}
    </section>
  )
}
function Fila({ k, children }: { k: string; children: React.ReactNode }) {
  if (children == null || children === '' || children === false) return null
  return <div className="grid grid-cols-[8.5rem_1fr] gap-2 border-b border-border/60 py-1.5 text-xs last:border-0"><dt className="text-text-muted">{k}</dt><dd className="min-w-0 break-words">{children}</dd></div>
}

export function FichaPieza({ id, cerrar }: { id: string; cerrar: () => void }) {
  const [actual, setActual] = useState(id)   // se puede saltar al reel o carrusel hermano sin cerrar
  const [f, setF] = useState<Ficha | null>(null)
  const [error, setError] = useState('')
  const [cuentas, setCuentas] = useState<Record<string, string>>({})
  useEffect(() => {
    setF(null); setError('')
    accionContenidoIA<Ficha>('ficha', { id: actual }).then(setF).catch((e) => setError((e as Error).message))
  }, [actual])
  useEffect(() => {
    acaFetch<{ cuentas: { ig_id: string; usuario: string }[] }>('/api/marketing/cuentas-ig').then((d) => setCuentas(Object.fromEntries(d.cuentas.map((c) => [c.ig_id, c.usuario])))).catch(() => undefined)
  }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && cerrar(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [cerrar])

  const quien = (id?: string | null, sistema?: string | null) => (id && f?.nombres[id]) || (sistema === 'estudio' ? 'Tu PC (estudio)' : sistema === 'publicador' ? 'El publicador' : sistema === 'nube' ? 'La nube' : sistema || '—')
  const p: Json = f?.pieza || {}
  const par: Json = p.parametros || {}
  const est: Json = p.generacion?.estudio || {}
  const costos: Json = p.generacion?.costos || {}
  const estado = ESTADOS[p.estado as keyof typeof ESTADOS]
  const ig = f?.publicado.instagram && !('error' in f.publicado.instagram) ? f.publicado.instagram : null
  // Historial: el registrado; si aún no existe la tabla (o la pieza es anterior), se arma con lo que guarda la pieza
  const eventos: Evento[] = f?.eventos?.length ? f.eventos : f ? ([
    { tipo: 'creada', detalle: {}, actor_id: p.created_by, actor: null, created_at: p.created_at },
    ...(p.aprobado_at ? [{ tipo: 'aprobada', detalle: {}, actor_id: p.aprobado_por, actor: null, created_at: p.aprobado_at }] : []),
    ...(p.estado === 'publicado' ? [{ tipo: 'publicada', detalle: {}, actor_id: null, actor: 'publicador', created_at: p.updated_at }] : []),
    ...(p.estado === 'cancelado' ? [{ tipo: 'cancelada', detalle: {}, actor_id: null, actor: null, created_at: p.updated_at }] : []),
  ] as Evento[]) : []

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={cerrar}>
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-surface p-4 shadow-2xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">Ficha de la pieza <Ayuda termino="ficha_pieza" /></p>
            <h2 className="text-base font-semibold leading-snug">{String(par.tema || p.propiedad_nombre || 'Pieza').slice(0, 160)}</h2>
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-lg p-1 hover:bg-white"><X size={18} /></button>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {!f && !error && <p className="py-10 text-center text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={14} />Cargando la ficha…</p>}
        {f && (
          <div className="grid gap-3">
            <Lecturas items={lecturasFicha(p as never, f.eventos, f.publicado.instagram)} titulo="¿Qué hago con esta pieza?" className="rounded-xl border border-border bg-white" />

            <Bloque n={1} titulo="Qué es">
              {Array.isArray(p.media_urls) && p.media_urls.length > 0 && <div className="mb-2"><BotonDescargar urls={mediosDePieza(p)} nombre={String(par.tema || p.propiedad_nombre || 'pieza')} /></div>}
              <dl>
                <Fila k="Tipo">{p.tipo === 'carrusel' ? `Carrusel${Array.isArray(p.media_urls) ? ` · ${p.media_urls.length} láminas` : ''}` : p.tipo === 'reel' ? `Reel${est.segundos ? ` · ${Math.round(est.segundos)} s` : ''}` : p.tipo}</Fila>
                <Fila k="Estado">{estado ? <span className={`rounded-full border px-2 py-0.5 text-[11px] ${estado.chip}`}>{estado.label}</span> : p.estado}</Fila>
                <Fila k="Etiqueta">{(par.etiquetas || []).map((t: string) => { const e = ETIQUETAS_CONTENIDO.find((x) => x.id === t); return <span key={t} className={`mr-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${e?.clase || ''}`}>{e?.nombre || t}</span> })}{!(par.etiquetas || []).length && <span className="text-text-muted">Sin etiqueta</span>}</Fila>
                <Fila k="Cuenta">{par.cuenta_ig ? (cuentas[par.cuenta_ig] ? `@${cuentas[par.cuenta_ig]}` : `Cuenta ${par.cuenta_ig}`) : 'La de siempre de la empresa'}</Fila>
                <Fila k="Estilo">{par.estilo || (par.motor_imagen && !['clipping', 'yapping'].includes(par.motor_imagen) ? `Sin estilo (${par.motor_imagen})` : null)}</Fila>
                <Fila k="Oferta">{par.oferta}</Fila>
                <Fila k="Palabra clave">{par.palabra_clave}</Fila>
                <Fila k="Programada">{p.estado === 'pendiente' || p.estado === 'publicado' ? fecha(p.fecha_programada) : null}</Fila>
              </dl>
            </Bloque>

            {['por_aprobar', 'pendiente', 'propuesta', 'por_generar', 'generando'].includes(p.estado) && <PrediccionViral id={actual} cuenta={par.cuenta_ig} />}
            {par.clip && <CriteriosClip clip={par.clip} enlaceFuente={par.fuente_video?.tipo === 'youtube' ? `${par.fuente_video.url}&t=${Math.floor(Number(par.clip.inicio) || 0)}s` : undefined} />}

            <Bloque n={2} titulo="Quién la pidió y para qué">
              <dl>
                <Fila k="Video largo">{par.fuente_video ? (par.fuente_video.tipo === 'youtube'
                  ? <><a href={par.fuente_video.url} target="_blank" rel="noreferrer" className="text-accent underline">{par.fuente_video.titulo || par.fuente_video.url}</a>{par.fuente_video.canal ? ` · canal ${par.fuente_video.canal}` : ''}{par.fuente_video.canal_propio ? ' (canal de la marca)' : ''}</>
                  : par.fuente_video.tipo === 'subido' ? `Archivo «${par.fuente_video.archivo}» subido desde el dispositivo` : `Archivo «${par.fuente_video.archivo}» de la carpeta ${par.fuente_video.carpeta || 'Material 321/Clipping'}`) : null}</Fila>
                <Fila k="Derechos">{par.derechos?.declarado_por ? <>{`${quien(par.derechos.declarado_por)} confirmó que el video es propio o con permiso · ${fecha(par.derechos.cuando)}`} <Ayuda termino="video_propio" /></> : null}</Fila>
                <Fila k="Clips pedidos">{par.origen === 'largo' ? `${par.clips} clips de ${par.duracion_clip?.min ?? 15} a ${par.duracion_clip?.max ?? 90} s · cierran con ${par.palabra_clave} (${par.destino})` : null}</Fila>
                <Fila k="La pidió">{`${quien(p.created_by)} · ${fecha(p.created_at)}`}</Fila>
                <Fila k="Desde">{HERRAMIENTA[par.herramienta] || (par.origen === 'tema' ? (p.tipo === 'carrusel' ? 'Carruseles' : 'Animaciones y Reels') : par.origen === 'largo' || par.origen === 'clip' ? 'Clips de un video largo' : par.origen === 'yapping' ? 'Yapping (hablar a cámara)' : par.origen) || null}</Fila>
                <Fila k="Programación">{f.regla?.nombre}</Fila>
                <Fila k="Plan del mes">{f.plan?.mes ? new Date(f.plan.mes).toLocaleDateString('es-EC', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : null}</Fila>
                <Fila k="Objetivo">{OBJETIVO[par.estrategia?.objetivo] || par.estrategia?.objetivo}</Fila>
                <Fila k="Público">{par.estrategia?.publico}</Fila>
                <Fila k="Dolor">{par.estrategia?.dolor}</Fila>
                <Fila k="Llamada">{par.estrategia?.llamada === 'whatsapp' ? 'Escribir por WhatsApp' : par.estrategia?.llamada === 'enlace' ? 'Ir al enlace' : par.estrategia?.llamada === 'comentar' ? 'Comentar una palabra' : null}</Fila>
                <Fila k="Aprobada de antemano">{par.publicar_al_terminar?.aprobado_por ? `Sí, por ${quien(par.publicar_al_terminar.aprobado_por)}: sale apenas pase la revisión` : null}</Fila>
                <Fila k="Serie">{par.serie?.total > 1 ? `${par.serie.nombre || ''} · parte ${par.serie.parte} de ${par.serie.total}${par.serie.votacion ? ' · el público decide' : ''}${par.serie.parte === par.serie.total ? ' · Final' : ''}` : null}{par.serie?.total > 1 ? <> <Ayuda termino="serie_completa" /></> : null}</Fila>
                <Fila k="Reel de prueba">{par.prueba_reel?.grupo ? <>Versión {par.prueba_reel.variante}{par.prueba_reel.sin_prueba ? ' · salió normal: Instagram no la aceptó como prueba' : ''}{par.prueba_reel.evaluado_at ? (par.prueba_reel.ganador ? ' · ganó' : ' · no ganó') : ' · resultado a las 24–72 h'}{par.prueba_reel.motivo && par.prueba_reel.evaluado_at ? ` (${par.prueba_reel.motivo})` : ''} <Ayuda termino="reels_de_prueba" /></> : null}</Fila>
                <Fila k="Cartera">{par.cartera ? <>{par.cartera === 'rinde' ? 'Lo que ya funciona' : par.cartera === 'variacion' ? 'Repite un reel ganador' : 'Apuesta nueva'}{par.tope_oferta ? ' · la oferta ya estaba en el tope del día' : ''} <Ayuda termino="cartera_contenido" /></> : null}</Fila>
                <Fila k="Línea de negocio">{par.linea_negocio ? <>{par.linea_negocio}{par.palabra_asignada ? ` · ${par.palabra_asignada}` : ' · sin palabra'} <Ayuda termino="linea_negocio" /></> : null}</Fila>
                <Fila k="Historia de embudo">{par.historia_embudo ? <>Paso {par.historia_embudo.orden} de {par.historia_embudo.de} <Ayuda termino="historias_embudo" /></> : null}</Fila>
                <Fila k="Lo que votó el público">{par.serie?.voto ? <>Opción {par.serie.voto.ganadora}{par.serie.voto.texto ? ` («${par.serie.voto.texto}»)` : ''} · A {par.serie.voto.conteo?.A} – B {par.serie.voto.conteo?.B} en la parte {par.serie.voto.de_parte} · {par.serie.voto.motivo} <Ayuda termino="serie_votacion" /></> : null}</Fila>
                <Fila k="Opciones para votar">{p.generacion?.estudio?.votacion?.A ? `A: ${p.generacion.estudio.votacion.A} · B: ${p.generacion.estudio.votacion.B || ''}` : null}</Fila>
                <Fila k={p.tipo === 'carrusel' ? 'Su reel' : 'Su carrusel'}>
                  {f.madre ? <button type="button" className="text-accent underline" onClick={() => setActual(f.madre!.id)}>Abrir el reel</button> : null}
                  {f.hijos.map((h) => <button key={h.id} type="button" className="mr-2 text-accent underline" onClick={() => setActual(h.id)}>Abrir el {h.tipo}</button>)}
                </Fila>
                <Fila k="Referentes">{Array.isArray(par.referentes) && par.referentes.length ? <>{par.referentes.map((r: Json) => `${r.obra}${r.cuenta ? ` (${r.cuenta})` : ''}`).join('; ')} <Ayuda termino="referente" /></> : null}</Fila>
                <Fila k="Adjuntos">{(par.adjuntos || []).length ? <ul className="list-disc pl-4">{par.adjuntos.map((a: Json, i: number) => <li key={i}>{a.url ? <a href={a.url} target="_blank" rel="noreferrer" className="text-accent underline">{a.nombre || a.tipo}</a> : a.nombre || a.tipo}</li>)}</ul> : null}</Fila>
              </dl>
              <details className="mt-2 text-xs"><summary className="cursor-pointer text-text-muted">Ver el pedido completo</summary><p className="mt-1 whitespace-pre-line rounded-lg bg-surface p-2">{par.tema}{par.indicaciones_agente ? `\n\n${par.indicaciones_agente}` : ''}</p></details>
            </Bloque>

            <Bloque n={3} titulo="Cómo se hizo">
              <dl>
                <Fila k="Hecha en">{est.ejecutor === 'claude_max' ? 'Tu PC (Claude Code, plan Max)' : est.ejecutor || (par.ejecutor === 'nube' ? 'La nube' : null)}</Fila>
                <Fila k="Costo">{costos.total_usd != null ? `US$ ${num(costos.total_usd, 3)}` : null}</Fila>
                <Fila k="Tiempo">{costos.pasos_s?.length ? costos.pasos_s.map((x: Json) => `${x.paso}: ${x.s < 90 ? `${Math.round(x.s)} s` : `${num(x.s / 60, 1)} min`}`).join(' · ') : null}</Fila>
                <Fila k="Intentos">{(est.intentos || []).length ? est.intentos.map((x: Json) => `${x.ejecutor}${x.error ? ` (falló: ${x.error})` : ' (bien)'}`).join(' · ') : null}</Fila>
                <Fila k="Revisión">{(est.revision?.avisos || []).length ? est.revision.avisos.join(' · ') : est.revision ? 'Pasó sin avisos' : null}</Fila>
                <Fila k="Último error">{p.error_mensaje}</Fila>
              </dl>
              {est.guion && <details className="mt-2 text-xs"><summary className="cursor-pointer text-text-muted">Ver el guion</summary><p className="mt-1 whitespace-pre-line rounded-lg bg-surface p-2">{typeof est.guion === 'string' ? est.guion : (est.guion.escenas || []).map((e: Json) => e.voz || e.titulo || '').filter(Boolean).join('\n')}</p></details>}
              {est.notas && <details className="mt-1 text-xs"><summary className="cursor-pointer text-text-muted">Notas de quien lo hizo</summary><p className="mt-1 whitespace-pre-line rounded-lg bg-surface p-2">{String(est.notas).slice(0, 3000)}</p></details>}
            </Bloque>

            <Bloque n={4} titulo="Historial" ayuda="historial_pieza">
              {!f.historial_disponible && <p className="mb-2 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">El historial paso a paso empieza a guardarse cuando se active en la base. Mientras, se muestra lo que la pieza ya tiene registrado.</p>}
              <ol className="relative border-l border-border pl-4">
                {eventos.map((e, i) => (
                  <li key={i} className="mb-3 last:mb-0">
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                    <p className="text-xs"><b>{NOMBRE_EVENTO[e.tipo] || e.tipo}</b> · <span className="text-text-muted">{fecha(e.created_at)} · {quien(e.actor_id, e.actor)}</span></p>
                    <DetalleEvento e={e} cuentas={cuentas} />
                  </li>
                ))}
              </ol>
            </Bloque>

            <Bloque n={5} titulo="Resultado">
              {p.estado !== 'publicado' && <p className="text-xs text-text-muted">Todavía no está publicada.</p>}
              {p.estado === 'publicado' && (
                <div className="grid gap-2 text-xs">
                  <div className="flex flex-wrap gap-2">
                    {ig?.metricas.enlace && <a href={ig.metricas.enlace} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 hover:border-accent"><ExternalLink size={12} /> Ver en Instagram</a>}
                    {f.publicado.facebook && <a href={f.publicado.facebook} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 hover:border-accent"><ExternalLink size={12} /> Ver en Facebook</a>}
                  </div>
                  {f.publicado.instagram && 'error' in f.publicado.instagram && <p className="text-amber-700">Instagram no dio sus números: {f.publicado.instagram.error}</p>}
                  {ig && (
                    <>
                      <p><span className={`mr-1 inline-block h-2.5 w-2.5 rounded-full ${ig.color === 'verde' ? 'bg-emerald-500' : ig.color === 'rojo' ? 'bg-red-500' : ig.color === 'amarillo' ? 'bg-amber-400' : 'bg-gray-300'}`} />{ig.motivo}</p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {[['Vistas', ig.metricas.vistas], ['Alcance', ig.metricas.alcance], ['Guardados', ig.metricas.guardados], ['Envíos', ig.metricas.envios], ['Comentarios', ig.metricas.comentarios], ['Visto en promedio', ig.metricas.tiempo_medio_s]].map(([k, v]) => (
                          <div key={String(k)} className="rounded-lg bg-surface p-2"><p className="text-[10px] text-text-muted">{k}</p><p className="text-sm font-semibold">{k === 'Visto en promedio' ? (v == null ? '—' : `${num(v as number, 1)} s`) : num(v as number)}</p></div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </Bloque>
          </div>
        )}
      </div>
    </div>
  )
}

function DetalleEvento({ e, cuentas }: { e: Evento; cuentas: Record<string, string> }) {
  const d = e.detalle || {}
  const partes: React.ReactNode[] = []
  if (e.tipo === 'creada' && d.estilo) partes.push(`Estilo ${d.estilo}`)
  if ((e.tipo === 'creada' || e.tipo === 'etiquetada') && d.etiquetas?.length) partes.push(`Etiqueta ${d.etiquetas.join(', ')}`)
  if ((e.tipo === 'creada' || e.tipo === 'etiquetada' || e.tipo === 'programada' || e.tipo === 'aprobada') && d.cuenta_ig) partes.push(`Cuenta ${cuentas[d.cuenta_ig] ? '@' + cuentas[d.cuenta_ig] : d.cuenta_ig}`)
  if (d.aprobada_de_antemano || d.de_antemano) partes.push('Aprobada de antemano: sale apenas pase la revisión')
  if (d.cuando && e.tipo !== 'creada') partes.push(`Sale: ${new Date(d.cuando).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'short', timeStyle: 'short' })}`)
  if (d.minutos != null) partes.push(`${d.minutos} min`)
  if (d.costo_usd != null) partes.push(`US$ ${Number(d.costo_usd).toFixed(3)}`)
  if (d.intento) partes.push(`Intento ${d.intento}`)
  if (d.pasa_a) partes.push(`Pasa a: ${d.pasa_a}`)
  if (e.tipo === 'anuncio') partes.push(`${d.adset ? `Conjunto «${d.adset}»` : 'Anuncio'} · ${d.estado === 'pausada' ? 'creado en pausa en Meta (lo activas tú)' : d.estado === 'borrador' ? 'guardado como borrador (sin subir a Meta)' : d.estado || ''}`)
  if (d.reintenta) partes.push('Lo vuelve a intentar en 10 min')
  return (
    <div className="mt-0.5 grid gap-1 text-[11px] text-text-muted">
      {partes.length > 0 && <p>{partes.join(' · ')}</p>}
      {d.indicaciones && <p className="rounded bg-surface p-1.5 text-text">«{d.indicaciones}»</p>}
      {d.error && <p className="text-red-700">{String(d.error).slice(0, 400)}</p>}
      {(d.version_anterior?.media_urls || []).length > 0 && <p>Versión anterior: {d.version_anterior.media_urls.slice(0, 10).map((u: string, i: number) => <a key={u} href={u} target="_blank" rel="noreferrer" className="mr-1.5 text-accent underline">{d.version_anterior.media_urls.length > 1 ? `lámina ${i + 1}` : 'ver video'}</a>)}</p>}
      {(d.media_urls || []).length > 0 && e.tipo === 'entregada' && <p>Entregó: {d.media_urls.slice(0, 10).map((u: string, i: number) => <a key={u} href={u} target="_blank" rel="noreferrer" className="mr-1.5 text-accent underline">{d.media_urls.length > 1 ? `lámina ${i + 1}` : 'ver video'}</a>)}</p>}
    </div>
  )
}
