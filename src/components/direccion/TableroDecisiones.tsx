'use client'

// DIRECCIÓN → DECISIONES (Byron, 2026-11-22: «necesito hablar solo contigo»; regla 12). Lo que Byron decide, visual y corto.
// Un solo componente para los dos lugares (Byron, 2026-11-23):
// - modo «hoy» (página de inicio, debajo de las 4 tarjetas): chips de categoría con su conteo y un carrusel horizontal de tarjetas
//   pequeñas (con el dedo en el celular, con flechas en escritorio). Solo lo pendiente, por urgencia y número.
// - modo «completo» (/direccion/decisiones): las mismas tarjetas en cuadrícula, con lo resuelto y sus lecturas.
// Cada tarjeta tiene Sí / No / Después y «Preguntar»: un chat con el Super Agente sobre esa decisión (gasta IA; muestra el costo).
// Se actualiza sola cada 60 s mientras la pestaña está a la vista, y al volver a ella.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUp, Check, ChevronLeft, ChevronRight, Clock, Loader2, MessageCircle, RotateCcw, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import ListaPro from '@/components/ListaPro'
import { Markdown } from '@/components/agente/ChatAgente'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { lecturasDecisiones } from '@/lib/lecturas-decisiones'
import { NOMBRE_URGENCIA, ordenCarrusel, resuelta, URGENCIAS, type Decision, type EstadoDecision, type MensajeDecision, type Urgencia } from '@/lib/direccion/decisiones'

interface Datos { decisiones: Decision[]; conteo: Record<Urgencia, number>; error: string | null; puedeResponder: boolean; leido: string }
const COLOR: Record<Urgencia, { chip: string; chipActivo: string; numero: string; borde: string }> = {
  hoy: { chip: 'border-red-200 bg-red-50 text-red-700', chipActivo: 'border-red-600 bg-red-600 text-white', numero: 'bg-red-100 text-red-700', borde: 'border-t-red-500' },
  decidir: { chip: 'border-amber-200 bg-amber-50 text-amber-800', chipActivo: 'border-amber-500 bg-amber-500 text-white', numero: 'bg-amber-100 text-amber-800', borde: 'border-t-amber-500' },
  sin_apuro: { chip: 'border-emerald-200 bg-emerald-50 text-emerald-700', chipActivo: 'border-emerald-600 bg-emerald-600 text-white', numero: 'bg-emerald-100 text-emerald-700', borde: 'border-t-emerald-500' },
}
const CADA_MS = 60000
const usdIA = (n?: number) => (n == null ? '' : `US$ ${n.toLocaleString('es-EC', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}`)

export default function TableroDecisiones({ modo = 'completo' }: { modo?: 'completo' | 'hoy' }) {
  const enHoy = modo === 'hoy'
  const [d, setD] = useState<Datos | null>(null)
  const [ocupado, setOcupado] = useState<number | null>(null)
  const [cat, setCat] = useState<Urgencia | ''>(enHoy ? 'hoy' : '')
  const [elegida, setElegida] = useState(false)     // Byron tocó un chip: ya no se cambia sola
  const [aqui, setAqui] = useState<Set<number>>(new Set())   // respondidas en esta vista: en Hoy quedan tachadas, no desaparecen
  const [chat, setChat] = useState<number | null>(null)
  const vivo = useRef(true)
  const fila = useRef<HTMLDivElement>(null)

  const cargar = useCallback(async () => {
    try { const r = await acaFetch<Datos>('/api/direccion/decisiones'); if (vivo.current) setD(r) } catch (e) { if (vivo.current && !enHoy) toast.error((e as Error).message) }
  }, [enHoy])
  useEffect(() => {
    vivo.current = true
    cargar()
    const t = setInterval(() => { if (document.visibilityState === 'visible') cargar() }, CADA_MS)
    const alVolver = () => { if (document.visibilityState === 'visible') cargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => { vivo.current = false; clearInterval(t); document.removeEventListener('visibilitychange', alVolver) }
  }, [cargar])
  // Por defecto «Hoy»; si al abrir Hoy está vacío, la primera categoría con algo (solo al abrir: después no salta sola)
  useEffect(() => {
    if (!enHoy || elegida || !d) return
    setElegida(true)
    if (!d.conteo.hoy) { const u = URGENCIAS.find((x) => d.conteo[x]); if (u) setCat(u) }
  }, [d, enHoy, elegida])

  const cambiar = (x: Decision) => setD((v) => v && { ...v, decisiones: v.decisiones.map((y) => (y.numero === x.numero ? x : y)) })
  const responder = async (x: Decision, estado: EstadoDecision) => {
    setOcupado(x.numero)
    setAqui((s) => new Set(s).add(x.numero))
    cambiar({ ...x, estado })   // se ve al instante; si el servidor falla, se vuelve a leer
    try { await acaFetch('/api/direccion/decisiones', { body: { numero: x.numero, estado } }); await cargar() }
    catch (e) { toast.error((e as Error).message); await cargar() } finally { setOcupado(null) }
  }

  if (!d) return enHoy ? null : <div className="p-6 text-sm text-text-muted"><Loader2 className="mr-2 inline animate-spin" size={16} />Cargando decisiones…</div>
  if (enHoy && !d.puedeResponder) return null
  const abierta = d.decisiones.find((x) => x.numero === chat) || null
  const tarjeta = (x: Decision) => (
    <TarjetaDecision x={x} tachada={resuelta(x) || (enHoy && x.estado !== 'pendiente')} puede={d.puedeResponder} ocupado={ocupado === x.numero}
      responder={responder} preguntar={() => setChat(x.numero)} />
  )
  const panel = abierta && <PanelPreguntar x={abierta} cerrar={() => setChat(null)} alResponder={(x) => { cambiar(x); setAqui((s) => new Set(s).add(x.numero)) }} />

  if (enHoy) {
    const items = d.decisiones.filter((x) => (x.estado === 'pendiente' || aqui.has(x.numero)) && (!cat || x.urgencia === cat)).sort(ordenCarrusel)
    const mover = (dir: number) => fila.current?.scrollBy({ left: dir * 236, behavior: 'smooth' })
    return (
      <section className="mb-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-semibold">Tus decisiones <Ayuda termino="decision_direccion" /></h2>
          <div className="flex items-center gap-1">
            <button onClick={() => mover(-1)} aria-label="Anteriores" className="hidden h-8 w-8 items-center justify-center rounded-full border border-border bg-white hover:bg-surface-alt sm:flex"><ChevronLeft size={16} /></button>
            <button onClick={() => mover(1)} aria-label="Siguientes" className="hidden h-8 w-8 items-center justify-center rounded-full border border-border bg-white hover:bg-surface-alt sm:flex"><ChevronRight size={16} /></button>
            <Link href="/direccion/decisiones" className="ml-1 inline-flex items-center gap-1 text-sm text-primary hover:underline">Todas <ArrowRight size={14} /></Link>
          </div>
        </div>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {URGENCIAS.map((u) => (
            <button key={u} onClick={() => { setCat(u); setElegida(true); fila.current?.scrollTo({ left: 0 }) }} aria-pressed={cat === u}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${cat === u ? COLOR[u].chipActivo : COLOR[u].chip}`}>
              {NOMBRE_URGENCIA[u]} <span className={`rounded-full px-1.5 text-xs ${cat === u ? 'bg-white/25' : 'bg-white'}`}>{d.conteo[u]}</span>
            </button>
          ))}
        </div>
        {d.error && <p className="mb-2 text-sm text-amber-800">No pude leer las decisiones ahora. Se vuelve a intentar sola.</p>}
        {items.length ? (
          <div ref={fila} className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:thin]">
            {items.map((x) => <div key={x.numero} className="w-[220px] shrink-0 snap-start">{tarjeta(x)}</div>)}
          </div>
        ) : <p className="rounded-xl border border-border bg-white px-4 py-3 text-sm text-text-muted">Nada pendiente en «{NOMBRE_URGENCIA[cat || 'hoy']}».</p>}
        {panel}
      </section>
    )
  }

  const items = d.decisiones.filter((x) => !cat || (x.urgencia === cat && !resuelta(x)))
  const grupoDe = (x: Decision) => (resuelta(x) ? 'Resueltas' : x.estado === 'con_nota' ? 'Respondidas con nota' : x.estado === 'despues' ? 'Para después' : 'Por decidir')
  return (
    <div>
      {d.error && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">No pude leer las decisiones ahora mismo. Se vuelve a intentar sola en unos segundos.</div>}
      <div className="mb-4 flex flex-wrap gap-2">
        {URGENCIAS.map((u) => (
          <button key={u} onClick={() => setCat(cat === u ? '' : u)} aria-pressed={cat === u}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${cat === u ? COLOR[u].chipActivo : COLOR[u].chip}`}>
            {NOMBRE_URGENCIA[u]} <span className={`rounded-full px-1.5 text-xs ${cat === u ? 'bg-white/25' : 'bg-white'}`}>{d.conteo[u]}</span>
          </button>
        ))}
      </div>
      <Lecturas items={lecturasDecisiones(d.decisiones)} />
      <ListaPro<Decision> id="direccion-decisiones" items={items} clave={(x) => String(x.numero)} nombrePlural="decisiones" vistaInicial="tarjetas"
        buscar={(x) => `${x.numero} ${x.titulo} ${x.contexto || ''} ${x.recomendacion || ''} ${x.sesion || ''}`}
        agrupar={[{ id: 'estado', titulo: 'Estado', valor: grupoDe, orden: ['Por decidir', 'Respondidas con nota', 'Para después', 'Resueltas'] }]} agruparInicial="estado"
        vacio={cat ? `Nada pendiente en «${NOMBRE_URGENCIA[cat]}».` : 'Nada por decidir.'}
        columnas={[
          { id: 'numero', titulo: '#', render: (x) => <b>{x.numero}</b>, ancho: '50px' },
          { id: 'titulo', titulo: 'Decisión', render: (x) => <span className={resuelta(x) ? 'text-text-muted line-through' : ''}><b>{x.titulo}</b>{x.contexto && <span className="block text-xs text-text-muted">{x.contexto}</span>}</span> },
          { id: 'rec', titulo: <>Recomiendo <Ayuda termino="recomendacion_direccion" /></>, render: (x) => (x.recomendacion ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{x.recomendacion}</span> : '—'), ancho: '160px', ocultarMovil: true },
          { id: 'estado', titulo: 'Respuesta', render: (x) => (x.nota ? `${x.respuesta}: ${x.nota}` : x.respuesta || '—'), ancho: '140px' },
        ]}
        acciones={(x) => d.puedeResponder ? <Botones x={x} ocupado={ocupado === x.numero} responder={responder} /> : null}
        tarjeta={tarjeta} />
      <p className="mt-3 text-center text-xs text-text-muted">Se actualiza sola · última lectura {new Date(d.leido).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}</p>
      {panel}
    </div>
  )
}

/** La tarjeta pequeña: número, título, una línea de contexto, la recomendación, Sí / No / Después y Preguntar. */
function TarjetaDecision({ x, tachada, puede, ocupado, responder, preguntar }: {
  x: Decision; tachada: boolean; puede: boolean; ocupado: boolean; responder: (x: Decision, e: EstadoDecision) => void; preguntar: () => void
}) {
  return (
    <div className={`flex h-full flex-col gap-2 rounded-2xl border border-border border-t-4 bg-white p-3 shadow-sm ${COLOR[x.urgencia].borde} ${tachada ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-2">
        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${COLOR[x.urgencia].numero}`}>{x.numero}</span>
        <p className={`line-clamp-2 text-sm font-semibold leading-snug ${tachada ? 'line-through' : ''}`}>{x.titulo}</p>
      </div>
      {x.contexto && <p className="truncate text-xs text-text-muted" title={x.contexto}>{x.contexto}</p>}
      <div className="flex flex-wrap gap-1 text-[11px]">
        {x.recomendacion && <span className="max-w-full truncate rounded-full bg-primary/10 px-2 py-0.5 text-primary">Recomiendo: {x.recomendacion}</span>}
        {x.estado === 'con_nota' && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-800">Con nota</span>}
        {x.para_direccion && x.estado === 'pendiente' && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-violet-800">Para dirección</span>}
        {resuelta(x) && <span className="rounded-full bg-surface-alt px-2 py-0.5 text-text-muted">{x.respuesta}</span>}
      </div>
      <div className="mt-auto flex flex-col gap-1.5">
        {puede && <Botones x={x} ocupado={ocupado} responder={responder} />}
        <button onClick={preguntar} className="inline-flex items-center justify-center gap-1 rounded-lg border border-border px-2 py-1.5 text-xs font-medium hover:bg-surface-alt">
          <MessageCircle size={13} />Preguntar{x.conversacion?.length ? ` (${Math.ceil(x.conversacion.length / 2)})` : ''}
        </button>
      </div>
    </div>
  )
}

function Botones({ x, ocupado, responder }: { x: Decision; ocupado: boolean; responder: (x: Decision, e: EstadoDecision) => void }) {
  if (resuelta(x) || x.estado === 'con_nota') return <button disabled={ocupado} onClick={() => responder(x, 'pendiente')} className="inline-flex items-center justify-center gap-1 py-1 text-xs text-text-muted hover:text-text"><RotateCcw size={12} />Deshacer</button>
  const b = 'inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold disabled:opacity-50'
  return (
    <div className="flex gap-1.5">
      <button disabled={ocupado} onClick={() => responder(x, 'si')} className={`${b} bg-emerald-600 text-white`}><Check size={13} />Sí</button>
      <button disabled={ocupado} onClick={() => responder(x, 'no')} className={`${b} bg-red-600 text-white`}><X size={13} />No</button>
      <button disabled={ocupado || x.estado === 'despues'} onClick={() => responder(x, 'despues')} className={`${b} border border-border bg-white`}><Clock size={13} />Después</button>
    </div>
  )
}

const SUGERENCIAS = ['Explícamelo simple', '¿Qué pasa si no decido?', '¿Cuánto cuesta?']

/** Chat sobre una decisión: panel lateral en escritorio, hoja desde abajo en el celular. */
function PanelPreguntar({ x, cerrar, alResponder }: { x: Decision; cerrar: () => void; alResponder: (x: Decision) => void }) {
  const [texto, setTexto] = useState('')
  const [pensando, setPensando] = useState(false)
  const [local, setLocal] = useState<MensajeDecision[]>([])   // lo enviado mientras responde
  const fin = useRef<HTMLDivElement>(null)
  const mensajes = [...(x.conversacion || []), ...local]
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [mensajes.length, pensando])
  useEffect(() => { const esc = (e: KeyboardEvent) => e.key === 'Escape' && cerrar(); window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc) }, [cerrar])

  const enviar = async (q: string) => {
    const m = q.trim()
    if (!m || pensando) return
    setTexto(''); setPensando(true); setLocal([{ rol: 'byron', texto: m, en: new Date().toISOString() }])
    try { const r = await acaFetch<{ decision: Decision }>('/api/direccion/decisiones/preguntar', { body: { numero: x.numero, mensaje: m } }); alResponder(r.decision) }
    catch (e) { toast.error((e as Error).message) } finally { setLocal([]); setPensando(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/30 sm:items-stretch" onClick={cerrar}>
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Preguntar sobre la decisión ${x.numero}`}
        className="flex h-[82vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:h-full sm:w-[420px] sm:rounded-none">
        <div className="flex items-start gap-3 border-b border-border p-4">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${COLOR[x.urgencia].numero}`}>{x.numero}</span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">{x.titulo}</p>
            {x.recomendacion && <p className="mt-0.5 text-xs text-primary">Recomiendo: {x.recomendacion}</p>}
          </div>
          <button onClick={cerrar} aria-label="Cerrar" className="rounded-full p-1 hover:bg-surface-alt"><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {x.contexto && <p className="rounded-xl bg-surface-alt px-3 py-2 text-xs text-text-muted">{x.contexto}</p>}
          {x.estado === 'con_nota' && <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-900">Respondida con nota: «{x.nota}». Dirección la lee.</p>}
          {x.para_direccion && x.estado === 'pendiente' && <p className="rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-900">El agente no pudo responder: pasó a dirección.</p>}
          {!mensajes.length && !pensando && (
            <div className="space-y-2">
              {SUGERENCIAS.map((s) => <button key={s} onClick={() => enviar(s)} className="block w-full rounded-lg border border-border px-3 py-2 text-left text-sm hover:bg-surface-alt">{s}</button>)}
              <p className="text-xs text-text-muted">También puedes contestar libre: «sí, pero con $3». Dirección lo lee.</p>
            </div>
          )}
          {mensajes.map((m, i) => m.rol === 'byron' ? (
            <div key={i} className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-white">{m.texto}</p></div>
          ) : (
            <div key={i} className="text-sm leading-relaxed text-text/90">
              <Markdown texto={m.texto} />
              {m.costo != null && <p className="mt-1 text-[11px] text-text-muted">{usdIA(m.costo)}{m.modelo ? ` · ${m.modelo.replace(/^claude-/, '')}` : ''}</p>}
            </div>
          ))}
          {pensando && <p className="flex items-center gap-2 text-sm text-text-muted"><Loader2 size={14} className="animate-spin" />Revisando los datos…</p>}
          <div ref={fin} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); enviar(texto) }} className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-end gap-2 rounded-xl border border-border px-3 py-2 focus-within:border-accent/50">
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={1} maxLength={1500} placeholder="Pregunta o contesta…"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(texto) } }}
              className="max-h-32 flex-1 resize-none bg-transparent py-1 text-sm outline-none" />
            <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar" className="rounded-lg bg-accent p-1.5 text-white disabled:opacity-30"><ArrowUp size={16} /></button>
          </div>
          <p className="mt-1 text-[11px] text-text-muted">Cada respuesta gasta IA (se muestra el costo).</p>
        </form>
      </div>
    </div>
  )
}
