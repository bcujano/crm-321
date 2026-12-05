'use client'

// Barra lateral derecha de las pantallas de creación de contenido y publicidad (dueño, 2026-12-05): el estado del estudio, el uso del plan de
// Claude (con lo gastado del límite de 5 horas) y la cola de producción, en cartas que se deslizan de lado. Cada carta lleva a su detalle.
// Las cuentas del medidor las hace lib/medidor-claude.ts; aquí solo se muestran. En pantallas angostas se muestra arriba, sin fijarse.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowUp, ChevronsUp, Pause, Play, Trash2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { accionContenidoIA, fetchContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import { siVisible } from '@/lib/useVivo'
import { origenDePieza } from '@/components/marketing/ColaGlobal'
import { enPausa, ordenarCola, type MovimientoCola } from '@/lib/marketing/cola'
import type { PiezaContenido } from '@/types'
import { tokensCorto, usoDelLimite, type Medidor } from '@/lib/medidor-claude'

interface Estudio { local: { vivo: boolean; estado?: string }; llaves: { anthropic: boolean; openai: boolean; google: boolean; github: boolean } }
interface ItemCola { id: string; tema: string; origen: string; haciendose: boolean; pausa: boolean }
interface Cola { enCola: number; armando: number; conError: number; porAprobar: number; lista: ItemCola[] }


function useLeer<T>(leer: () => Promise<T>, cada: number): T | null | undefined {
  const [d, setD] = useState<T | null | undefined>(undefined)
  useEffect(() => {
    const f = () => leer().then(setD).catch(() => setD((x) => x ?? null))
    void f()
    const t = setInterval(siVisible(() => void f()), cada)
    const ya = () => void f()
    window.addEventListener('cola-cambio', ya)
    return () => { clearInterval(t); window.removeEventListener('cola-cambio', ya) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return d
}

function Seccion({ titulo, ayuda, detalle, children, peso, filas }: { titulo: string; ayuda: string; detalle: string; children: React.ReactNode; peso?: number; filas?: string }) {
  return (
    <section className="flex min-h-0 min-w-0 flex-col" style={{ flex: `${peso ?? 1} 1 0` }}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-text-muted">{titulo} <Ayuda termino={ayuda} lado="izquierda" /></h3>
        <Link href={detalle} className="text-[11px] text-accent hover:underline">Ver todo</Link>
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-1.5" style={filas ? { gridTemplateRows: filas } : undefined}>{children}</div>
    </section>
  )
}

/** Baldosa del bento: ocupa 1 o 2 columnas y se estira a lo alto de su fila. */
function Carta({ href, titulo, ancho, lista, children }: { href: string; titulo: string; ancho?: boolean; lista?: boolean; children: React.ReactNode }) {
  const caja = `flex min-w-0 flex-col gap-1 overflow-hidden rounded-xl border border-border bg-white p-2 transition-colors hover:border-accent ${ancho ? 'col-span-2' : ''}`
  const rotulo = 'text-[10px] font-medium uppercase tracking-wide text-text-muted'
  // La lista lleva botones: no puede ser un enlace entero; solo su título lleva al detalle.
  if (lista) return (
    <div className={caja}>
      <Link href={href} className={`${rotulo} hover:text-accent`}>{titulo}</Link>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto pr-1">{children}</div>
    </div>
  )
  return (
    <Link href={href} className={caja}>
      <p className={rotulo}>{titulo}</p>
      <div className="min-w-0">{children}</div>
    </Link>
  )
}

function Contenido({ fija }: { fija?: boolean }) {
  const m = useLeer(() => acaFetch<{ medidor: Medidor }>('/api/marketing/medidor-claude').then((r) => r.medidor), 60000)
  const e = useLeer(() => acaFetch<{ estado: Estudio }>('/api/marketing/estudio').then((r) => r.estado), 30000)
  const c = useLeer<Cola>(async () => {
    const d = await fetchContenidoIA(new Date(Date.now() - 20 * 86400e3).toISOString(), new Date(Date.now() + 30 * 86400e3).toISOString())
    const todas = new Map([...(d.piezas || []), ...(d.por_aprobar || []), ...(d.en_proceso || [])].map((p) => [p.id, p]))
    const n = (est: string) => [...todas.values()].filter((p) => p.estado === est && !(p.parametros as { borrada?: unknown } | undefined)?.borrada).length
    const piezas = [...todas.values()] as PiezaContenido[]
    const item = (p: PiezaContenido, haciendose: boolean): ItemCola => ({ id: p.id, tema: String((p.parametros as { tema?: string } | undefined)?.tema || 'Sin tema'), origen: origenDePieza(p), haciendose, pausa: enPausa(p) })
    const lista = [...piezas.filter((p) => p.estado === 'generando').map((p) => item(p, true)), ...ordenarCola(piezas.filter((p) => p.estado === 'por_generar')).map((p) => item(p, false))]
    return { enCola: n('por_generar'), armando: n('generando'), conError: n('error_generacion'), porAprobar: n('por_aprobar'), lista }
  }, 30000)
  const [ocupado, setOcupado] = useState(false)
  async function hacer(id: string, mov: MovimientoCola | 'quitar') {
    if (mov === 'quitar' && !confirm('¿Quitar esta pieza de la cola? Se cancela.')) return
    setOcupado(true)
    try { await (mov === 'quitar' ? accionContenidoIA('borrar', { id }) : accionContenidoIA('cola', { id, mov })); window.dispatchEvent(new Event('cola-cambio')) }
    catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }
  const btn = 'inline-flex h-6 min-w-6 items-center justify-center rounded border border-border px-1 text-text-muted hover:border-accent hover:text-text disabled:opacity-30'
  const pt = (ok: boolean) => <span className={`mr-1 inline-block h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-gray-300'}`} />
  const nada = (txt: string) => <p className="mt-1 text-[11px] text-text-muted">{txt}</p>
  const L = m ? usoDelLimite(m) : null
  const pct = L?.pct ?? null
  const color = pct == null ? 'bg-gray-300' : pct >= 90 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className={fija ? 'flex h-full flex-col gap-3' : 'grid gap-4 sm:grid-cols-3'}>
      <Seccion titulo="Plan de Claude" ayuda="medidor_claude" detalle="/marketing/plan-claude#uso-claude" peso={2.1}>
        {m === undefined ? <Carta href="/marketing/plan-claude#uso-claude" titulo="Límite de 5 horas" ancho>{nada('Leyendo…')}</Carta>
          : m === null ? <Carta href="/marketing/plan-claude#uso-claude" titulo="Límite de 5 horas" ancho>{nada('No se pudo leer el uso del plan.')}</Carta>
          : (<>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="Límite de 5 horas" ancho>
              <p className="flex items-center gap-1 text-base font-semibold text-text">{pct == null ? 'Sin dato' : `${pct} %`} <Ayuda termino="limite_5h_plan" lado="izquierda" /></p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-alt"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct ?? 0)}%` }} /></div>
              <p className="mt-1 text-[11px] text-text-muted">
                {m.pausa.en_pausa ? `En pausa hasta las ${m.pausa.hora}`
                  : pct == null ? (L && L.tope == null ? 'Aún no hay tope medido (el plan no ha parado al estudio).' : 'Faltan tokens medidos de las últimas 5 h.')
                  : `${tokensCorto(L!.tokens)} de ${tokensCorto(L!.tope!)} tokens del tope medido`}
              </p>
            </Carta>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="Hoy">
              <p className="text-base font-semibold text-text">{m.hoy.corridas} <span className="text-[11px] font-normal text-text-muted">corrida{m.hoy.corridas === 1 ? '' : 's'}</span></p>
              <p className="text-[11px] text-text-muted">{m.hoy.reels} reel{m.hoy.reels === 1 ? '' : 's'} · {m.hoy.carruseles} carrusel{m.hoy.carruseles === 1 ? '' : 'es'}</p>
              <p className="text-[11px] text-text-muted">{m.hoy.corridas && !m.hoy.con_tokens ? 'tokens: sin dato' : `${tokensCorto(m.hoy.tokens)} tokens`}</p>
            </Carta>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="7 días">
              <p className="text-base font-semibold text-text">{m.siete_dias.corridas} <span className="text-[11px] font-normal text-text-muted">corridas</span></p>
              <p className="text-[11px] text-text-muted">{m.siete_dias.reels} reels · {m.siete_dias.carruseles} carr.</p>
              <p className="text-[11px] text-text-muted">{m.siete_dias.corridas && !m.siete_dias.con_tokens ? 'tokens: sin dato' : `${tokensCorto(m.siete_dias.tokens)} tokens`}</p>
            </Carta>
          </>)}
      </Seccion>

      <Seccion titulo="Estudio" ayuda="estado_estudio" detalle="/marketing/plan-claude#estudio" peso={1.1}>
        {e === undefined ? <Carta href="/marketing/plan-claude#estudio" titulo="Tu PC" ancho>{nada('Leyendo…')}</Carta>
          : e === null ? <Carta href="/marketing/plan-claude#estudio" titulo="Tu PC" ancho>{nada('No se pudo leer el estudio.')}</Carta>
          : (<>
            <Carta href="/marketing/plan-claude#estudio" titulo="Tu PC">
              <p className="text-sm font-semibold text-text">{pt(e.local.vivo)}{e.local.vivo ? (e.local.estado === 'trabajando' ? 'Trabajando' : 'Conectado') : 'Apagado'}</p>
              {nada(e.local.vivo ? 'Con tu plan, sin costo extra' : 'Las piezas salen por la nube')}
            </Carta>
            <Carta href="/marketing/plan-claude#estudio" titulo="Nube y llaves">
              <p className="flex flex-wrap gap-x-2 text-[11px] text-text-muted">
                <span className="whitespace-nowrap">{pt(e.llaves.anthropic)}Claude</span><span className="whitespace-nowrap">{pt(e.llaves.openai)}OpenAI</span>
                <span className="whitespace-nowrap">{pt(e.llaves.google)}Voz</span><span className="whitespace-nowrap">{pt(e.llaves.github)}Arranque</span>
              </p>
            </Carta>
          </>)}
      </Seccion>

      <Seccion titulo="Cola" ayuda="cola_estudio" detalle="/marketing/cola" peso={2.6} filas="auto minmax(0,1fr)">
        {c === undefined ? <Carta href="/marketing/cola" titulo="En cola" ancho>{nada('Leyendo…')}</Carta>
          : c === null ? <Carta href="/marketing/cola" titulo="En cola" ancho>{nada('No se pudo leer la cola.')}</Carta>
          : (<>
            <Carta href="/marketing/cola" titulo="En cola"><p className="text-base font-semibold text-text">{c.enCola}</p>{nada(c.armando ? `${c.armando} armándose` : 'Esperan turno')}</Carta>
            <Carta href="/marketing/cola" titulo="Por aprobar"><p className="text-base font-semibold text-text">{c.porAprobar}</p>{nada('Para revisar')}</Carta>
            <Carta href="/marketing/cola" titulo={`Lista${c.conError ? ` · ${c.conError} con error` : ''}`} ancho lista>
              {c.lista.length === 0 ? nada('No hay piezas en cola.') : (
                <ol className="grid gap-1.5">
                  {c.lista.map((i, k) => {
                    const pos = k - c.armando
                    const ultimo = k === c.lista.length - 1
                    return (
                      <li key={i.id} className="rounded-md bg-surface-alt px-1.5 py-1 text-[11px] leading-tight">
                        <div className="flex items-start gap-1.5">
                          <span className={`mt-px w-4 shrink-0 text-right ${i.haciendose ? 'text-accent' : 'text-text-muted'}`}>{i.haciendose ? '▶' : pos + 1}</span>
                          <span className="min-w-0"><span className="block truncate text-text">{i.tema}</span><span className="block truncate text-text-muted">{i.origen}{i.pausa ? ' · en pausa' : ''}</span></span>
                        </div>
                        {!i.haciendose && (
                          <div className="mt-1 flex gap-1 pl-5">
                            <button type="button" className={btn} disabled={ocupado || pos === 0} onClick={() => void hacer(i.id, 'primero')} title="Mandar primero" aria-label="Mandar primero"><ChevronsUp size={12} /></button>
                            <button type="button" className={btn} disabled={ocupado || pos === 0} onClick={() => void hacer(i.id, 'subir')} title="Subir" aria-label="Subir un lugar"><ArrowUp size={12} /></button>
                            <button type="button" className={btn} disabled={ocupado || ultimo} onClick={() => void hacer(i.id, 'bajar')} title="Bajar" aria-label="Bajar un lugar"><ArrowDown size={12} /></button>
                            <button type="button" className={btn} disabled={ocupado} onClick={() => void hacer(i.id, i.pausa ? 'reanudar' : 'pausar')} title={i.pausa ? 'Reanudar' : 'Pausar'} aria-label={i.pausa ? 'Reanudar' : 'Pausar'}>{i.pausa ? <Play size={12} /> : <Pause size={12} />}</button>
                            <button type="button" className={`${btn} ml-auto hover:text-red-600`} disabled={ocupado} onClick={() => void hacer(i.id, 'quitar')} title="Quitar de la cola" aria-label="Quitar de la cola"><Trash2 size={12} /></button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}
            </Carta>
          </>)}
      </Seccion>
    </div>
  )
}

/** Envuelve una pantalla: contenido a la izquierda y la barra fija a la derecha (mismo ancho que la barra principal); en angosto va arriba. */
export function ConBarraLateral({ children }: { children: React.ReactNode }) {
  // Deja libre el lado derecho de toda la página (incluida la barra del agente): la regla está en globals.css
  useEffect(() => { document.body.classList.add('con-barra-derecha'); return () => document.body.classList.remove('con-barra-derecha') }, [])
  return (
    <>
      <aside className="fixed right-0 top-0 z-30 hidden h-screen w-64 overflow-hidden border-l border-border bg-surface p-3 xl:block" aria-label="Estudio, plan de Claude y cola">
        <Contenido fija />
      </aside>
      <div className="mb-4 xl:hidden"><Contenido /></div>
      {children}
    </>
  )
}
