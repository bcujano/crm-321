'use client'

// Barra lateral derecha de las pantallas de creación de contenido y publicidad (dueño, 2026-12-05). Tres secciones con título:
//  · Plan de Claude: carrusel de tarjetas (límite de 5 h con en qué se gasta y costo equivalente · uso con gráfico · último límite).
//  · Estudio: una sola tarjeta (tu PC, llaves y gasto del mes por proveedor de API).
//  · Cola: la lista de piezas con su código y las acciones para ordenarla. La cola completa vive en Animaciones y Reels (#cola).
// Las cuentas las hace lib/medidor-claude.ts; aquí solo se muestran. En pantallas angostas se muestra arriba, sin fijarse.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowDown, ArrowUp, ChevronsUp, Layers, Monitor, Pause, Play, Trash2, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import { siVisible } from '@/lib/useVivo'
import { origenDePieza } from '@/components/marketing/ColaGlobal'
import { codigoPieza, enPausa, ordenarCola, type MovimientoCola } from '@/lib/marketing/cola'
import type { PiezaContenido } from '@/types'
import { tokensCorto, type Corrida, type GastoProveedor, type Medidor } from '@/lib/medidor-claude'

interface Estudio { local: { vivo: boolean; estado?: string }; llaves: { anthropic: boolean; openai: boolean; google: boolean; github: boolean } }
interface ItemCola { id: string; codigo: string; tema: string; origen: string; tipo: string; haciendose: boolean; pausa: boolean; nube: boolean }
interface FilaCola { id: string; estado: string; tipo: string; created_at: string; fecha_programada: string | null; tema?: string | null; orden?: string | null; pausa?: string | null; ejec?: string | null; motor?: string | null; origen?: string | null; herr?: string | null; video_base?: string | null; codigo?: string | null }
interface LimitesPlan {
  leido_at?: string
  error?: string | null
  intento_at?: string | null
  cinco_horas?: { pct: number | null; reinicia?: string | null }
  semanal?: { pct: number | null; reinicia?: string | null }
  consumo?: { at: string; tipo: string; pct_antes: number | null; pct_despues: number | null; reinicia?: string | null; sube: number | null }[]
}
interface DatosMedidor { medidor: Medidor; corridas7d: Corrida[]; limites_plan?: LimitesPlan | null; proveedores_mes?: GastoProveedor[] }

const DETALLE_PLAN = '/marketing/plan-claude#uso-claude'
const DETALLE_ESTUDIO = '/marketing/plan-claude#estudio'
const DETALLE_COLA = '/marketing/animaciones#cola'
const TIPO: Record<string, string> = { reel: 'Reel', carrusel: 'Carrusel', post: 'Imagen', imagen: 'Imagen', story: 'Historia' }
const usd = (x: number) => `US$ ${x.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const plural = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`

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

function Seccion({ titulo, ayuda, detalle, peso, filas, children }: { titulo: string; ayuda: string; detalle: string; peso: number; filas?: string; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 min-w-0 flex-col" style={{ flex: `${peso} 1 0` }}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-text-muted">{titulo} <Ayuda termino={ayuda} lado="izquierda" /></h3>
        <Link href={detalle} className="text-[11px] text-accent hover:underline">Ver todo</Link>
      </div>
      <div className="flex min-h-0 flex-1 flex-col" style={filas ? { display: 'grid', gridTemplateRows: filas } : undefined}>{children}</div>
    </section>
  )
}

const caja = 'flex min-h-0 min-w-0 flex-col gap-1.5 overflow-hidden rounded-xl border border-border bg-white p-2.5'
const rotulo = 'text-[10px] font-medium uppercase tracking-wide text-text-muted'
const suave = 'text-[11px] text-text-muted'

/** Carrusel de tarjetas con puntos: cada tarjeta ocupa todo el ancho y el dedo (o el cursor) las desliza. */
function Carrusel({ tarjetas }: { tarjetas: { clave: string; titulo: string; cuerpo: React.ReactNode }[] }) {
  const pista = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const ir = (k: number) => pista.current?.scrollTo({ left: k * (pista.current.clientWidth), behavior: 'smooth' })
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5">
      <div ref={pista} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="flex min-h-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tarjetas.map((t) => (
          <Link key={t.clave} href={DETALLE_PLAN} className={`${caja} w-full shrink-0 snap-center overflow-y-auto transition-colors hover:border-accent`}>
            <p className={rotulo}>{t.titulo}</p>
            {t.cuerpo}
          </Link>
        ))}
      </div>
      <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Tarjetas del plan de Claude">
        {tarjetas.map((t, k) => (
          <button key={t.clave} type="button" role="tab" aria-selected={k === i} aria-label={t.titulo} onClick={() => ir(k)}
            className={`h-1.5 rounded-full transition-all ${k === i ? 'w-4 bg-accent' : 'w-1.5 bg-border hover:bg-text-muted'}`} />
        ))}
      </div>
    </div>
  )
}

function Barra({ pct, color }: { pct: number; color: string }) {
  return <div className="h-1.5 overflow-hidden rounded-full bg-surface-alt"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></div>
}

function horaDe(iso?: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString('es-EC', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
}
const colorPct = (pct: number | null) => (pct == null ? 'bg-gray-300' : pct >= 90 ? 'bg-red-500' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-500')

// Porcentaje REAL del plan (el mismo de «Límites de uso del plan» de Claude), leído por la PC del estudio. Sin lectura reciente: «Sin dato».
function TarjetaLimite({ m, lp }: { m: Medidor; lp?: LimitesPlan | null }) {
  const leido = lp?.leido_at ? new Date(lp.leido_at).getTime() : 0
  const fresco = leido > 0 && Date.now() - leido < 20 * 60_000
  const pct = fresco ? lp?.cinco_horas?.pct ?? null : null
  const sem = fresco ? lp?.semanal?.pct ?? null : null
  const reinicia = fresco ? lp?.cinco_horas?.reinicia : null
  const delLimite = (lp?.consumo || []).filter((c) => c.sube != null && c.reinicia === lp?.cinco_horas?.reinicia)
  const porTipo = new Map<string, number>()
  for (const c of delLimite) porTipo.set(c.tipo, (porTipo.get(c.tipo) || 0) + (c.sube || 0))
  const partidas = [...porTipo.entries()].map(([tipo, sube]) => ({ tipo, sube: Math.round(sube * 10) / 10 })).filter((x) => x.sube > 0).sort((x, y) => y.sube - x.sube)
  const t = m.cinco_horas
  return (
    <>
      <p className="flex items-baseline gap-1.5 text-xl font-semibold leading-none text-text">{pct == null ? 'Sin dato' : `${pct} %`} <Ayuda termino="limite_5h_plan" lado="izquierda" />
        <span className="text-[11px] font-normal text-text-muted">del límite de 5 h</span></p>
      <Barra pct={pct ?? 0} color={colorPct(pct)} />
      <p className={suave}>
        {m.pausa.en_pausa ? `En pausa hasta las ${m.pausa.hora}`
          : pct == null ? (lp?.error ? `No se pudo leer el plan: ${lp.error}` : 'Sin lectura reciente del plan: la PC del estudio debe estar encendida y actualizada.')
          : `Se restablece ${horaDe(reinicia) || 'más tarde'}`}
      </p>
      {sem != null && (
        <div className="grid gap-0.5 text-[11px]">
          <div className="flex justify-between gap-2"><span className="text-text">Límite semanal</span><span className="text-text-muted">{sem} %{lp?.semanal?.reinicia ? ` · se restablece ${horaDe(lp.semanal.reinicia)}` : ''}</span></div>
          <Barra pct={sem} color={colorPct(sem)} />
        </div>
      )}
      <p className={`${rotulo} mt-0.5`}>En qué se gasta (puntos del límite)</p>
      {partidas.length === 0 ? <p className={suave}>{fresco ? 'Aún no se ha medido ninguna pieza en este límite.' : 'Sin dato.'}</p> : (
        <ul className="grid gap-1">
          {partidas.map((x) => (
            <li key={x.tipo} className="grid gap-0.5 text-[11px]">
              <div className="flex justify-between gap-2"><span className="text-text">{x.tipo === 'carrusel' ? 'Carruseles' : 'Reels'}</span><span className="text-text-muted">{x.sube} %</span></div>
              <Barra pct={x.sube} color="bg-accent/70" />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-1.5 text-[11px] text-text-muted">
        <span className="inline-flex items-center gap-1">Costo equivalente <Ayuda termino="costo_equivalente_claude" lado="izquierda" /></span>
        <b className="text-text">{t.corridas && !t.con_tokens ? 'sin dato' : usd(t.costo_usd)}</b>
      </p>
    </>
  )
}

function TarjetaUso({ m }: { m: Medidor }) {
  const porTokens = m.por_dia.some((x) => x.con_tokens > 0)
  const valor = (x: Medidor['por_dia'][number]) => (porTokens ? x.tokens : x.corridas)
  const max = Math.max(1, ...m.por_dia.map(valor))
  const fila = (nombre: string, t: Medidor['hoy']) => (
    <div className="rounded-md bg-surface-alt px-2 py-1 text-[11px]">
      <div className="flex justify-between gap-2"><b className="text-text">{nombre}</b><span className="text-text-muted">{plural(t.corridas, 'corrida', 'corridas')} · {t.minutos} min</span></div>
      <div className="flex justify-between gap-2 text-text-muted">
        <span>{t.reels} reels · {t.carruseles} carr.</span>
        <span>{t.corridas && !t.con_tokens ? 'tokens: sin dato' : `${tokensCorto(t.tokens)} tokens`}{t.con_tokens ? ` · ${usd(t.costo_usd)}` : ''}</span>
      </div>
    </div>
  )
  return (
    <>
      <p className={`${suave} -mt-1`}>{porTokens ? 'Tokens por día' : 'Corridas por día'}, últimos 7 días</p>
      <div className="flex h-16 items-end gap-1" role="img" aria-label={porTokens ? 'Tokens procesados por día, últimos 7 días' : 'Corridas por día, últimos 7 días'}>
        {m.por_dia.map((x) => (
          <div key={x.dia} className="flex flex-1 flex-col items-center gap-0.5" title={`${x.dia}: ${x.corridas} corrida(s), ${tokensCorto(x.tokens)} tokens`}>
            <div className="w-full rounded-sm bg-accent/70" style={{ height: `${Math.max(valor(x) ? 4 : 1, Math.round((valor(x) / max) * 40))}px` }} />
            <span className="text-[9px] text-text-muted">{x.etiqueta}</span>
          </div>
        ))}
      </div>
      {fila('Hoy', m.hoy)}
      {fila('7 días', m.siete_dias)}
    </>
  )
}

function TarjetaUltimoLimite({ m }: { m: Medidor }) {
  const u = m.ultimo_limite
  return (
    <>
      <p className="flex items-center gap-1 text-sm font-semibold text-text">
        <span className={`inline-block h-2 w-2 rounded-full ${m.pausa.en_pausa ? 'bg-amber-500' : 'bg-emerald-500'}`} />
        {m.pausa.en_pausa ? `En pausa hasta las ${m.pausa.hora}` : 'Disponible'}
      </p>
      {u ? (
        <>
          <p className={suave}>Último límite: <b className="text-text">{u.titulo}</b>, {u.fecha} a las {u.hora}.</p>
          <p className={suave}>En las 5 horas antes: {plural(u.corridas_5h_antes, 'corrida', 'corridas')}{u.tokens_5h_antes > 0 ? ` · ${tokensCorto(u.tokens_5h_antes)} tokens` : ''}.</p>
        </>
      ) : <p className={suave}>El plan aún no ha parado al estudio.</p>}
      <p className={`${suave} mt-auto`}>El plan tiene un límite cada 5 horas y otro semanal; al llegar, la cola sigue sola cuando se renueva.</p>
    </>
  )
}

function TarjetaEstudio({ e, proveedores }: { e: Estudio; proveedores: GastoProveedor[] | null }) {
  const pt = (ok: boolean) => <span className={`mr-1 inline-block h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-gray-300'}`} />
  const sale = e.local.vivo ? 'tu PC, sin costo' : e.llaves.anthropic ? 'la nube (Claude API)' : e.llaves.openai ? 'la nube (OpenAI)' : 'el motor clásico'
  return (
    <Link href={DETALLE_ESTUDIO} className={`${caja} h-full overflow-y-auto transition-colors hover:border-accent`}>
      <p className={rotulo}>Tu PC y llaves</p>
      <p className="text-sm font-semibold text-text">{pt(e.local.vivo)}{e.local.vivo ? (e.local.estado === 'trabajando' ? 'Trabajando en una pieza' : 'Conectada') : 'Apagada'}</p>
      <p className={suave}>El próximo reel sale por <b className="text-text">{sale}</b>.</p>
      <div className="grid grid-cols-2 gap-x-2 text-[11px] text-text-muted">
        <span>{pt(e.llaves.anthropic)}Claude API</span><span>{pt(e.llaves.openai)}OpenAI</span>
        <span>{pt(e.llaves.google)}Voz de Google</span><span>{pt(e.llaves.github)}Arranque</span>
      </div>
      <p className={`${rotulo} mt-0.5 flex items-center gap-1`}>Gasto del mes con llave <Ayuda termino="gasto_api_mes" lado="izquierda" /></p>
      {proveedores === null ? <p className={suave}>No se pudo leer el gasto.</p> : proveedores.length === 0 ? <p className={suave}>Sin pedidos por llave este mes.</p> : (
        <ul className="grid gap-0.5">
          {proveedores.map((p) => (
            <li key={p.proveedor} className="flex justify-between gap-2 text-[11px]"><span className="text-text">{p.proveedor}</span><span className="text-text-muted">{usd(p.usd)} · {plural(p.llamadas, 'pedido', 'pedidos')}</span></li>
          ))}
        </ul>
      )}
      <p className={`${suave} mt-auto`}>Saldo: en la consola de cada proveedor.</p>
    </Link>
  )
}

function ListaCola({ lista, fija }: { lista: ItemCola[]; fija?: boolean }) {
  const [ocupado, setOcupado] = useState(false)
  const armando = lista.filter((i) => i.haciendose).length
  async function hacer(id: string, mov: MovimientoCola | 'quitar') {
    if (mov === 'quitar' && !confirm('¿Quitar esta pieza de la cola? Se cancela.')) return
    setOcupado(true)
    try { await (mov === 'quitar' ? accionContenidoIA('borrar', { id }) : accionContenidoIA('cola', { id, mov })); window.dispatchEvent(new Event('cola-cambio')) }
    catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }
  const btn = 'inline-flex h-6 min-w-6 items-center justify-center rounded border border-border bg-white px-1 text-text-muted hover:border-accent hover:text-text disabled:opacity-30'
  return (
    <div className={`${caja} ${fija ? 'h-full' : 'max-h-[45vh]'}`}>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {lista.length === 0 ? <p className={suave}>No hay piezas en la cola.</p> : (
          <ol className="grid gap-1.5">
            {lista.map((i, k) => {
              const pos = k - armando
              return (
                <li key={i.id} className={`rounded-md px-1.5 py-1 text-[11px] leading-tight ${i.haciendose ? 'bg-accent/10' : i.pausa ? 'bg-amber-50' : 'bg-surface-alt'}`}>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-4 shrink-0 text-right ${i.haciendose ? 'text-accent' : 'text-text-muted'}`}>{i.haciendose ? '▶' : pos + 1}</span>
                    <span className="rounded bg-white px-1 font-mono text-[10px] font-semibold text-text" title="Código de la pieza">{i.codigo}</span>
                    <span className="truncate text-text">{TIPO[i.tipo] || i.tipo}</span><span className="truncate text-text-muted">· {i.origen}{i.pausa ? ' · en pausa' : ''}</span>
                  </div>
                                    {!i.haciendose && (
                    <div className="mt-1 flex gap-1 pl-5">
                      <button type="button" className={btn} disabled={ocupado || pos === 0} onClick={() => void hacer(i.id, 'primero')} title="Mandar primero" aria-label="Mandar primero"><ChevronsUp size={12} /></button>
                      <button type="button" className={btn} disabled={ocupado || pos === 0} onClick={() => void hacer(i.id, 'subir')} title="Subir" aria-label="Subir un lugar"><ArrowUp size={12} /></button>
                      <button type="button" className={btn} disabled={ocupado || k === lista.length - 1} onClick={() => void hacer(i.id, 'bajar')} title="Bajar" aria-label="Bajar un lugar"><ArrowDown size={12} /></button>
                      {i.nube && <button type="button" className={`${btn} gap-1 text-[10px] font-medium text-amber-800`} disabled={ocupado} onClick={() => void hacer(i.id, 'a_pc')} title="Que la haga tu PC con el plan (hoy esperaba a la nube)"><Monitor size={12} />Mi PC</button>}
                      <button type="button" className={btn} disabled={ocupado} onClick={() => void hacer(i.id, i.pausa ? 'reanudar' : 'pausar')} title={i.pausa ? 'Reanudar' : 'Pausar'} aria-label={i.pausa ? 'Reanudar' : 'Pausar'}>{i.pausa ? <Play size={12} /> : <Pause size={12} />}</button>
                      <button type="button" className={`${btn} ml-auto hover:text-red-600`} disabled={ocupado} onClick={() => void hacer(i.id, 'quitar')} title="Quitar de la cola" aria-label="Quitar de la cola"><Trash2 size={12} /></button>
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </div>
  )
}

function Contenido({ fija }: { fija?: boolean }) {
  const d = useLeer(() => acaFetch<DatosMedidor>('/api/marketing/medidor-claude'), 300000)
  const e = useLeer(() => acaFetch<{ estado: Estudio }>('/api/marketing/estudio').then((r) => r.estado), 120000)
  const lista = useLeer<ItemCola[]>(async () => {
    const r = await accionContenidoIA<{ piezas: FilaCola[] }>('cola_lista')
    const aPieza = (f: FilaCola) => ({ id: f.id, estado: f.estado, tipo: f.tipo, created_at: f.created_at, fecha_programada: f.fecha_programada,
      parametros: { orden_cola: f.orden, en_pausa: f.pausa === 'true' ? true : undefined, ejecutor: f.ejec, motor_imagen: f.motor, origen: f.origen, herramienta: f.herr, video_base: f.video_base === 'true', codigo_pieza: f.codigo } }) as unknown as PiezaContenido
    const item = (f: FilaCola, haciendose: boolean): ItemCola => {
      const p = aPieza(f)
      return { id: f.id, codigo: codigoPieza(p), tema: f.tema || 'Sin tema', origen: origenDePieza(p), tipo: f.tipo, haciendose, pausa: enPausa(p), nube: f.ejec === 'nube' }
    }
    const espera = r.piezas.filter((f) => f.estado === 'por_generar')
    const orden = new Map(ordenarCola(espera.map(aPieza)).map((p, k) => [p.id, k]))
    return [...r.piezas.filter((f) => f.estado === 'generando').map((f) => item(f, true)), ...espera.sort((x, y) => (orden.get(x.id) ?? 0) - (orden.get(y.id) ?? 0)).map((f) => item(f, false))]
  }, 45000)
  const aviso = (txt: string) => <div className={caja}><p className={suave}>{txt}</p></div>

  const tarjetas = d && d.medidor.hay_datos ? [
    { clave: 'limite', titulo: 'Límite de 5 horas', cuerpo: <TarjetaLimite m={d.medidor} lp={d.limites_plan} /> },
    { clave: 'uso', titulo: 'Uso del plan', cuerpo: <TarjetaUso m={d.medidor} /> },
    { clave: 'pausa', titulo: 'Estado y último límite', cuerpo: <TarjetaUltimoLimite m={d.medidor} /> },
  ] : []
  return (
    <div className={fija ? 'flex h-full flex-col gap-3' : 'grid gap-4 md:grid-cols-3'}>
      <Seccion titulo="Plan de Claude" ayuda="medidor_claude" detalle={DETALLE_PLAN} peso={2.1}>
        {d === undefined ? aviso('Leyendo…') : d === null ? aviso('No se pudo leer el uso del plan.')
          : !d.medidor.hay_datos ? aviso('Todavía no hay corridas de Claude registradas: aparecen después del primer reel o carrusel que haga el estudio.')
          : <Carrusel tarjetas={tarjetas} />}
      </Seccion>

      <Seccion titulo="Estudio" ayuda="estado_estudio" detalle={DETALLE_ESTUDIO} peso={2.3}>
        {e === undefined ? aviso('Leyendo…') : e === null ? aviso('No se pudo leer el estudio.') : <TarjetaEstudio e={e} proveedores={d ? (d.proveedores_mes ?? []) : null} />}
      </Seccion>

      <Seccion titulo="Cola" ayuda="cola_estudio" detalle={DETALLE_COLA} peso={2.4}>
        {lista === undefined ? aviso('Leyendo…') : lista === null ? aviso('No se pudo leer la cola.') : <ListaCola lista={lista} fija={fija} />}
      </Seccion>
    </div>
  )
}

/** En el celular la barra no cabe: un botón flotante abre lo mismo en una hoja (solo se lee y se refresca mientras está abierta). */
function HojaMovil() {
  const [abierta, setAbierta] = useState(false)
  const ruta = usePathname()
  useEffect(() => { setAbierta(false) }, [ruta])
  useEffect(() => {
    if (!abierta) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierta(false) }
    window.addEventListener('keydown', tecla)
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = antes }
  }, [abierta])
  return (
    <div className="xl:hidden">
      <button type="button" onClick={() => setAbierta(true)} aria-label="Abrir el panel del estudio: plan de Claude, estudio y cola"
        className="fixed bottom-4 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-white shadow-lg active:scale-95">
        <Layers size={18} /> Estudio
      </button>
      {abierta && (
        <div className="fixed inset-0 z-[60] flex items-end bg-black/50" onClick={() => setAbierta(false)}>
          <div role="dialog" aria-modal="true" aria-label="Estudio, plan de Claude y cola"
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-3 pb-6 shadow-xl"
            onClick={(e) => { e.stopPropagation(); if ((e.target as HTMLElement).closest('a')) setAbierta(false) }}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-text">Estudio, plan de Claude y cola</p>
              <button type="button" onClick={() => setAbierta(false)} aria-label="Cerrar" className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-alt"><X size={18} /></button>
            </div>
            <Contenido />
          </div>
        </div>
      )}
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
      <HojaMovil />
      {children}
    </>
  )
}
