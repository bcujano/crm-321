'use client'

// La cola del estudio, en todas las pantallas de Marketing (dueño, 2026-12-01: «la cola debe estar en todos lados donde se genere contenido»).
// Cada pieza se identifica (de qué herramienta viene, qué tipo es, para qué marca y qué dice) y se administra: mandar primero, subir, bajar,
// pausar, empezar ahora o quitar. Arriba va lo que el estudio está haciendo en este momento.
import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronsUp, Loader2, Monitor, Pause, Play, Trash2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA, fetchContenidoIA } from '@/lib/api'
import { acaFetch } from '@/lib/academy/cliente'
import { toast } from '@/lib/toast'
import { siVisible } from '@/lib/useVivo'
import { avancePieza } from '@/lib/marketing/avance'
import { codigoPieza, enPausa, ordenarCola, type MovimientoCola } from '@/lib/marketing/cola'
import type { PiezaContenido } from '@/types'

const TIPO: Record<string, string> = { reel: 'Reel', carrusel: 'Carrusel', post: 'Post', story: 'Historia' }
const boton = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-border px-2 text-[11px] hover:border-accent disabled:opacity-40 sm:min-h-8 sm:min-w-8'

type Par = { tema?: string; origen?: string; herramienta?: string; motor_imagen?: string; motor?: string; cuenta_ig?: string; video_base?: boolean; ejecutor?: string; reintentos?: number }

/** De dónde viene la pieza, en palabras de quien la pidió. */
export function origenDePieza(p: { parametros?: unknown }): string {
  const x = (p.parametros || {}) as Par
  if (x.video_base || x.herramienta === 'higgsfield-motion') return 'Motion sobre Higgsfield'
  if (x.origen === 'higgsfield_reel') return 'Higgsfield'
  if (x.motor_imagen === 'carrusel') return 'Carruseles'
  if (x.motor_imagen === 'remotion') return 'Motion graphics · Remotion'
  if (x.motor_imagen === 'hyperframes') return 'Motion graphics'
  return 'Contenido'
}

export function ColaGlobal() {
  const [cola, setCola] = useState<PiezaContenido[]>([])
  const [ahora, setAhora] = useState<PiezaContenido[]>([])
  const [marcas, setMarcas] = useState<Record<string, string>>({})
  const [ocupado, setOcupado] = useState('')
  const [conError, setConError] = useState(0)
  const [fallo, setFallo] = useState('')
  const [cargada, setCargada] = useState(false)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const cargar = useCallback(async () => {
    try {
      const d = await fetchContenidoIA(new Date(Date.now() - 20 * 86400e3).toISOString(), new Date(Date.now() + 30 * 86400e3).toISOString())
      const todas = new Map([...(d.piezas || []), ...(d.por_aprobar || []), ...(d.en_proceso || [])].map((p) => [p.id, p as PiezaContenido]))
      setCola(ordenarCola([...todas.values()].filter((p) => p.estado === 'por_generar')))
      setAhora([...todas.values()].filter((p) => p.estado === 'generando'))
      setConError([...todas.values()].filter((p) => p.estado === 'error_generacion' && !(p.parametros as { borrada?: unknown } | undefined)?.borrada).length)
      setFallo('')
    } catch (e) { setFallo((e as Error).message || 'No se pudo leer la cola') }
    setCargada(true)
  }, [])
  useEffect(() => {
    void cargar()
    const t = setInterval(siVisible(() => void cargar()), 20000)
    return () => clearInterval(t)
  }, [cargar])
  useEffect(() => {
    acaFetch<{ cuentas: { ig_id: string; nombre: string; usuario: string }[] }>('/api/marketing/cuentas-ig')
      .then((d) => setMarcas(Object.fromEntries(d.cuentas.map((c) => [c.ig_id, c.nombre || `@${c.usuario}`])))).catch(() => undefined)
  }, [])

  async function mover(id: string, mov: MovimientoCola) {
    setOcupado(id + mov)
    try { await accionContenidoIA('cola', { id, mov }); await cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function quitar(id: string) {
    setOcupado(id + 'quitar')
    try { await accionContenidoIA('borrar', { id }); toast.success('Quitada de la cola'); await cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  const alternar = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  async function lote(mov: 'pausar' | 'reanudar' | 'primero' | 'borrar') {
    const ids = [...sel].filter((id) => cola.some((p) => p.id === id))
    if (!ids.length) return
    if (mov === 'borrar' && !confirm(`¿Quitar ${ids.length} pieza${ids.length === 1 ? '' : 's'} de la cola? Se cancelan y salen de todas las listas.`)) return
    setOcupado('lote')
    try {
      const r = await accionContenidoIA<{ cambiadas: number }>('cola_lote', { ids, mov })
      toast.success(`${r.cambiadas} pieza${r.cambiadas === 1 ? '' : 's'}: ${{ pausar: 'en pausa', reanudar: 'reanudadas', primero: 'al principio de la cola', borrar: 'quitadas' }[mov]}`)
      setSel(new Set()); await cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function reponer() {
    if (!confirm(`¿Volver a poner en la cola las piezas que fallaron (hasta 40 por vez)? Se reparten en horas libres del calendario y se hacen de nuevo.`)) return
    setOcupado('reponer')
    try {
      const r = await accionContenidoIA<{ repuestas: number; quedan: number }>('reponer_errores')
      toast.success(`${r.repuestas} vuelven a la cola${r.quedan ? ` · quedan ${r.quedan} con error: toca el botón otra vez` : ''}`)
      await cargar()
    } catch (e) { toast.error((e as Error).message) }
    setOcupado('')
  }
  async function empezar() {
    try {
      const r = await accionContenidoIA<{ ocupado?: boolean }>('generar_ahora')
      toast.success(r.ocupado ? 'El motor ya está trabajando' : 'El motor arrancó')
    } catch (e) { toast.error((e as Error).message) }
  }

  if (!cola.length && !ahora.length && !conError) {
    return (
      <div className="min-w-0 max-w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm">
        <span className="font-semibold">Cola del estudio</span> <Ayuda termino="cola_estudio" />
        <span className="ml-2 text-xs text-text-muted">{fallo ? `No se pudo leer la cola (${fallo}). Se reintenta sola.` : cargada ? 'Vacía: no hay piezas esperando ni haciéndose.' : 'Leyendo…'}</span>
      </div>
    )
  }
  const fila = (p: PiezaContenido, i: number | null) => {
    const par = (p.parametros || {}) as Par
    const pausa = enPausa(p)
    const tema = String(par.tema || p.propiedad_nombre || '').trim()
    const marca = par.cuenta_ig ? marcas[par.cuenta_ig] : ''
    const gen = (p as unknown as { generacion?: { progreso?: string; progreso_at?: string } }).generacion
    const progreso = String(gen?.progreso || '')
    const pct = i === null ? avancePieza(progreso, gen?.progreso_at) : null
    return (
      <li key={p.id} className={`flex min-w-0 flex-wrap items-center gap-2 rounded-lg border px-2 py-1.5 text-xs ${i === null ? 'border-accent/40 bg-accent/5' : pausa ? 'border-amber-300 bg-amber-50/60' : 'border-border'}`}>
        {i !== null && <input type="checkbox" className="h-4 w-4 shrink-0" checked={sel.has(p.id)} onChange={() => alternar(p.id)} aria-label="Elegir esta pieza" />}
        <span className="w-6 shrink-0 text-center font-semibold text-text-muted">{i === null ? <Loader2 size={14} className="mx-auto animate-spin text-accent" /> : i + 1}</span>
        <span className="shrink-0 rounded bg-surface-alt px-1.5 py-0.5 font-mono text-[11px] font-semibold" title="Código de la pieza">{codigoPieza(p)}</span>
        <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">{origenDePieza(p)}</span>
        <span className="shrink-0 rounded-full bg-surface-alt px-2 py-0.5 text-[11px]">{TIPO[p.tipo] || p.tipo}</span>
        {marca && <span className="shrink-0 rounded-full bg-surface-alt px-2 py-0.5 text-[11px]">{marca}</span>}
        {par.ejecutor === 'nube' && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800" title="Esta pieza espera a la nube; tu PC no la toma">Espera la nube</span>}
        {par.ejecutor === 'pc' && <span className="shrink-0 rounded-full bg-surface-alt px-2 py-0.5 text-[11px]">En la PC</span>}
        {pausa && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">En pausa</span>}
        <span className="min-w-0 flex-1 truncate" title={tema}>{i === null && progreso ? `Ahora: ${progreso}` : tema || 'Sin tema'}</span>
        {i === null && <span className="flex w-full items-center gap-2" role="progressbar" aria-valuenow={pct ?? undefined} aria-valuemin={0} aria-valuemax={100}><span className="h-2 flex-1 overflow-hidden rounded-full bg-border"><span className={`block h-full rounded-full bg-accent transition-all duration-700 ${pct === null ? 'w-1/3 animate-pulse' : ''}`} style={pct === null ? undefined : { width: `${pct}%` }} /></span><span className="w-12 text-right text-[11px] text-text-muted">{pct === null ? '…' : `≈ ${pct} %`}</span></span>}
        {i !== null && (
          <span className="flex shrink-0 gap-1">
            <button type="button" className={boton} disabled={!!ocupado || i === 0} onClick={() => void mover(p.id, 'primero')} title="Mandar primero"><ChevronsUp size={13} /><span className="hidden sm:inline">Primero</span></button>
            <button type="button" className={boton} disabled={!!ocupado || i === 0} onClick={() => void mover(p.id, 'subir')} aria-label="Subir un lugar" title="Subir"><ArrowUp size={13} /></button>
            <button type="button" className={boton} disabled={!!ocupado || i === cola.length - 1} onClick={() => void mover(p.id, 'bajar')} aria-label="Bajar un lugar" title="Bajar"><ArrowDown size={13} /></button>
            {par.ejecutor === 'nube' && <button type="button" className={boton} disabled={!!ocupado} onClick={() => void mover(p.id, 'a_pc')} title="Que la haga tu PC con el plan"><Monitor size={13} /><span className="hidden sm:inline">Mi PC</span></button>}
            <button type="button" className={boton} disabled={!!ocupado} onClick={() => void mover(p.id, pausa ? 'reanudar' : 'pausar')}>{pausa ? <Play size={13} /> : <Pause size={13} />}{pausa ? 'Reanudar' : 'Pausar'}</button>
            <button type="button" className={boton} disabled={!!ocupado} onClick={() => void quitar(p.id)} aria-label="Quitar de la cola" title="Quitar de la cola"><Trash2 size={13} /></button>
          </span>
        )}
      </li>
    )
  }
  return (
    <details open={ahora.length > 0 || cola.length <= 4} className="min-w-0 max-w-full overflow-hidden rounded-xl border border-border bg-surface p-3">
      <summary className="cursor-pointer text-sm font-semibold">Cola del estudio · {ahora.length ? `${ahora.length} haciéndose` : ''}{ahora.length && cola.length ? ' · ' : ''}{cola.length ? `${cola.length} esperando` : ''}{conError ? `${ahora.length || cola.length ? ' · ' : ''}${conError} con error` : ''} <Ayuda termino="cola_estudio" />
        <span className="ml-2 text-xs font-normal text-text-muted">El estudio las hace de arriba hacia abajo.</span></summary>
      {cola.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" className="h-4 w-4" checked={sel.size > 0 && cola.every((p) => sel.has(p.id))}
            onChange={(e) => setSel(e.target.checked ? new Set(cola.map((p) => p.id)) : new Set())} /> Elegir todas</label>
          {sel.size > 0 && <>
            <span className="font-medium">{sel.size} elegida{sel.size === 1 ? '' : 's'}</span>
            <button type="button" className={boton} disabled={!!ocupado} onClick={() => void lote('primero')}><ChevronsUp size={13} /> Primero</button>
            <button type="button" className={boton} disabled={!!ocupado} onClick={() => void lote('pausar')}><Pause size={13} /> Pausar</button>
            <button type="button" className={boton} disabled={!!ocupado} onClick={() => void lote('reanudar')}><Play size={13} /> Reanudar</button>
            <button type="button" className={`${boton} text-red-600`} disabled={!!ocupado} onClick={() => void lote('borrar')}><Trash2 size={13} /> Quitar</button>
            <button type="button" className={boton} onClick={() => setSel(new Set())}>Limpiar</button>
          </>}
        </div>
      )}
      <ol className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-1.5">{ahora.map((p) => fila(p, null))}{cola.map((p, i) => fila(p, i))}</ol>
      {cola.length > 0 && !ahora.length && <button type="button" onClick={() => void empezar()} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-accent/40 px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent/10"><Play size={12} /> Empezar ahora</button>}
      {conError > 0 && (
        <button type="button" disabled={!!ocupado} onClick={() => void reponer()}
          className="mt-2 ml-0 inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40">
          {ocupado === 'reponer' ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />} Reponer {conError} con error a la cola
        </button>
      )}
    </details>
  )
}
