'use client'

// Barra lateral derecha de las pantallas de creación de contenido y publicidad (dueño, 2026-12-05): el estado del estudio, el uso del plan de
// Claude (con lo gastado del límite de 5 horas) y la cola de producción, en cartas que se deslizan de lado. Cada carta lleva a su detalle.
// Las cuentas del medidor las hace lib/medidor-claude.ts; aquí solo se muestran. En pantallas angostas se muestra arriba, sin fijarse.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { fetchContenidoIA } from '@/lib/api'
import { siVisible } from '@/lib/useVivo'
import { tokensCorto, usoDelLimite, type Medidor } from '@/lib/medidor-claude'

interface Estudio { local: { vivo: boolean; estado?: string }; llaves: { anthropic: boolean; openai: boolean; google: boolean; github: boolean } }
interface Cola { enCola: number; armando: number; conError: number; porAprobar: number }

const usd = (x: number) => `US$ ${x.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function useLeer<T>(leer: () => Promise<T>, cada: number): T | null | undefined {
  const [d, setD] = useState<T | null | undefined>(undefined)
  useEffect(() => {
    const f = () => leer().then(setD).catch(() => setD((x) => x ?? null))
    void f()
    const t = setInterval(siVisible(() => void f()), cada)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return d
}

function Seccion({ titulo, ayuda, detalle, children, relleno }: { titulo: string; ayuda: string; detalle: string; children: React.ReactNode; relleno?: boolean }) {
  return (
    <section className={`flex min-w-0 flex-col ${relleno ? 'flex-1' : ''}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-text-muted">{titulo} <Ayuda termino={ayuda} lado="izquierda" /></h3>
        <Link href={detalle} className="text-[11px] text-accent hover:underline">Ver todo</Link>
      </div>
      <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-2">{children}</div>
    </section>
  )
}

/** Baldosa del bento: ocupa 1 o 2 columnas y se estira a lo alto de su fila. */
function Carta({ href, titulo, ancho, children }: { href: string; titulo: string; ancho?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`flex min-w-0 flex-col gap-1.5 rounded-xl border border-border bg-white p-2.5 transition-colors hover:border-accent ${ancho ? 'col-span-2' : ''}`}>
      <p className="text-[10px] font-medium uppercase tracking-wide text-text-muted">{titulo}</p>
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
    return { enCola: n('por_generar'), armando: n('generando'), conError: n('error_generacion'), porAprobar: n('por_aprobar') }
  }, 30000)
  const pt = (ok: boolean) => <span className={`mr-1 inline-block h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-gray-300'}`} />
  const nada = (txt: string) => <p className="mt-1 text-[11px] text-text-muted">{txt}</p>
  const L = m ? usoDelLimite(m) : null
  const pct = L?.pct ?? null
  const color = pct == null ? 'bg-gray-300' : pct >= 90 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className={fija ? 'flex h-full flex-col gap-4' : 'grid gap-4 sm:grid-cols-3'}>
      <Seccion titulo="Plan de Claude" ayuda="medidor_claude" detalle="/marketing/plan-claude#uso-claude" relleno>
        {m === undefined ? <Carta href="/marketing/plan-claude#uso-claude" titulo="Límite de 5 horas" ancho>{nada('Leyendo…')}</Carta>
          : m === null ? <Carta href="/marketing/plan-claude#uso-claude" titulo="Límite de 5 horas" ancho>{nada('No se pudo leer el uso del plan.')}</Carta>
          : (<>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="Límite de 5 horas" ancho>
              <p className="flex items-center gap-1 text-lg font-semibold text-text">{pct == null ? 'Sin dato' : `${pct} %`} <Ayuda termino="limite_5h_plan" lado="izquierda" /></p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-alt"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct ?? 0)}%` }} /></div>
              <p className="mt-1 text-[11px] text-text-muted">
                {m.pausa.en_pausa ? `En pausa hasta las ${m.pausa.hora}`
                  : pct == null ? (L && L.tope == null ? 'El plan aún no ha parado al estudio: no hay tope medido.' : 'Faltan tokens medidos de las últimas 5 h.')
                  : `${tokensCorto(L!.tokens)} de ${tokensCorto(L!.tope!)} tokens (lo que había cuando paró la última vez)`}
              </p>
              <p className="text-[11px] text-text-muted">{m.cinco_horas.corridas} corrida{m.cinco_horas.corridas === 1 ? '' : 's'} en 5 h · {m.cinco_horas.reels} reel{m.cinco_horas.reels === 1 ? '' : 's'}, {m.cinco_horas.carruseles} carrusel{m.cinco_horas.carruseles === 1 ? '' : 'es'}</p>
            </Carta>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="Hoy">
              <p className="text-lg font-semibold text-text">{m.hoy.corridas} <span className="text-[11px] font-normal text-text-muted">corrida{m.hoy.corridas === 1 ? '' : 's'}</span></p>
              <p className="text-[11px] text-text-muted">{m.hoy.reels} reel{m.hoy.reels === 1 ? '' : 's'} · {m.hoy.carruseles} carrusel{m.hoy.carruseles === 1 ? '' : 'es'} · {m.hoy.minutos} min</p>
              <p className="text-[11px] text-text-muted">{m.hoy.corridas && !m.hoy.con_tokens ? 'tokens: sin dato' : `${tokensCorto(m.hoy.tokens)} tokens`}</p>
            </Carta>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="7 días">
              <p className="text-lg font-semibold text-text">{m.siete_dias.corridas} <span className="text-[11px] font-normal text-text-muted">corridas</span></p>
              <p className="text-[11px] text-text-muted">{m.siete_dias.reels} reels · {m.siete_dias.carruseles} carruseles</p>
              <p className="text-[11px] text-text-muted">{m.siete_dias.corridas && !m.siete_dias.con_tokens ? 'tokens: sin dato' : `${tokensCorto(m.siete_dias.tokens)} tokens`}</p>
            </Carta>
            <Carta href="/marketing/plan-claude#uso-claude" titulo="Con llave este mes" ancho>
              <p className="text-lg font-semibold text-text">{usd(m.api_mes.usd)}</p>
              <p className="text-[11px] text-text-muted">{m.api_mes.llamadas} llamada{m.api_mes.llamadas === 1 ? '' : 's'} a Claude por API</p>
            </Carta>
          </>)}
      </Seccion>

      <Seccion titulo="Estudio" ayuda="estado_estudio" detalle="/marketing/plan-claude#estudio" relleno>
        {e === undefined ? <Carta href="/marketing/plan-claude#estudio" titulo="Tu PC" ancho>{nada('Leyendo…')}</Carta>
          : e === null ? <Carta href="/marketing/plan-claude#estudio" titulo="Tu PC" ancho>{nada('No se pudo leer el estudio.')}</Carta>
          : (<>
            <Carta href="/marketing/plan-claude#estudio" titulo="Tu PC" ancho>
              <p className="text-sm font-semibold text-text">{pt(e.local.vivo)}{e.local.vivo ? (e.local.estado === 'trabajando' ? 'Trabajando' : 'Conectado') : 'Apagado'}</p>
              {nada(e.local.vivo ? 'Hace las piezas con tu plan de Claude, sin costo extra.' : 'Sin la PC, las piezas esperan o salen por la nube.')}
            </Carta>
            <Carta href="/marketing/plan-claude#estudio" titulo="Nube y llaves" ancho>
              <p className="text-[11px] text-text-muted">{pt(e.llaves.anthropic)}Claude por API · {pt(e.llaves.openai)}OpenAI</p>
              <p className="text-[11px] text-text-muted">{pt(e.llaves.google)}Voz de Google · {pt(e.llaves.github)}Arranque en la nube</p>
            </Carta>
          </>)}
      </Seccion>

      <Seccion titulo="Cola" ayuda="cola_estudio" detalle="/marketing/cola" relleno>
        {c === undefined ? <Carta href="/marketing/cola" titulo="En cola" ancho>{nada('Leyendo…')}</Carta>
          : c === null ? <Carta href="/marketing/cola" titulo="En cola" ancho>{nada('No se pudo leer la cola.')}</Carta>
          : (<>
            <Carta href="/marketing/cola" titulo="En cola"><p className="text-lg font-semibold text-text">{c.enCola}</p>{nada(c.armando ? `Se está armando ${c.armando} ahora` : 'Esperando turno del estudio')}</Carta>
            <Carta href="/marketing/cola" titulo="Por aprobar"><p className="text-lg font-semibold text-text">{c.porAprobar}</p>{nada('Listas para que las revises')}</Carta>
            <Carta href="/marketing/cola" titulo="Con error" ancho><p className={`text-lg font-semibold ${c.conError ? 'text-red-600' : 'text-text'}`}>{c.conError}</p>{nada(c.conError ? 'Se pueden reponer a la cola' : 'Ninguna')}</Carta>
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
      <aside className="fixed right-0 top-0 z-30 hidden h-screen w-64 overflow-y-auto border-l border-border bg-surface p-3 xl:block" aria-label="Estudio, plan de Claude y cola">
        <Contenido fija />
      </aside>
      <div className="mb-4 xl:hidden"><Contenido /></div>
      {children}
    </>
  )
}
