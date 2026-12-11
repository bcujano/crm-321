'use client'

// Vista del sistema en movimiento (referencia: Relay): tabla de leads, probabilidad y una paleta donde el Gerente de Ventas IA mueve un lead.
// Es una demostración con DATOS DE EJEMPLO (se rotula así): nada aquí es de un cliente real. Se repite sola mientras está a la vista.
import { useEffect, useRef, useState } from 'react'
import { Bot, Check, Command as CommandIcon, Search } from 'lucide-react'

const FILAS = [
  { id: 'a', nombre: 'Familia Andrade', inicial: 'A', etapa: 'Calificado', valor: 185000, prob: 72, dueño: 'Daniela', sig: 'Agendar visita' },
  { id: 'b', nombre: 'Marcela Ruiz', inicial: 'M', etapa: 'Cotizado', valor: 92500, prob: 58, dueño: 'Tomás', sig: 'Enviar cotización' },
  { id: 'c', nombre: 'Grupo Sierra', inicial: 'G', etapa: 'Negociación', valor: 310000, prob: 81, dueño: 'Daniela', sig: 'Revisión de contrato' },
  { id: 'd', nombre: 'Esteban Paredes', inicial: 'E', etapa: 'Contactado', valor: 64000, prob: 34, dueño: 'Camila', sig: 'Llamar el jueves' },
  { id: 'e', nombre: 'Inversiones Quito Norte', inicial: 'I', etapa: 'Calificado', valor: 143800, prob: 66, dueño: 'Tomás', sig: 'Enviar fichas' },
]
const ORDEN = ['Nuevo', 'Contactado', 'Calificado', 'Cotizado', 'Visita agendada', 'Negociación', 'Ganado']
const FRASE = 'Mueve a Familia Andrade a Visita agendada'
const usd = (n: number) => '$' + n.toLocaleString('es-EC')

export default function DemoEmbudo() {
  const raiz = useRef<HTMLDivElement>(null)
  const [paso, setPaso] = useState(0) // 0 reposo · 1 escribiendo · 2 listo para enviar · 3 ejecutado
  const [letras, setLetras] = useState(0)
  const [etapaA, setEtapaA] = useState('Calificado')
  const [vista, setVista] = useState<'tabla' | 'tablero'>('tabla')

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (quieto) { setPaso(3); setEtapaA('Visita agendada'); setLetras(FRASE.length); return }
    let vivo = true, visible = false
    const timers: number[] = []
    const esperar = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)))
    const ciclo = async () => {
      while (vivo) {
        if (!visible) { await esperar(400); continue }
        setPaso(0); setEtapaA('Calificado'); setLetras(0); await esperar(1400)
        setPaso(1)
        for (let i = 1; i <= FRASE.length && vivo; i++) { setLetras(i); await esperar(38) }
        setPaso(2); await esperar(900)
        setPaso(3); setEtapaA('Visita agendada'); await esperar(4200)
      }
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0.35 })
    io.observe(el); void ciclo()
    return () => { vivo = false; io.disconnect(); timers.forEach(clearTimeout) }
  }, [])

  const filas = FILAS.map((f) => (f.id === 'a' ? { ...f, etapa: etapaA, prob: etapaA === 'Visita agendada' ? 84 : f.prob } : f))
  const ganado = filas.reduce((t, f) => t + (f.etapa === 'Ganado' ? f.valor : 0), 0)
  const enProceso = filas.reduce((t, f) => t + f.valor, 0)

  return (
    <div ref={raiz} className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_40px_120px_-40px_rgba(255,106,26,0.45)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent to-transparent opacity-70" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5 text-sm">
        <div className="flex items-center gap-2 text-text-muted"><span>Embudo</span><span>/</span><b className="text-text">Ventas del mes</b></div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-border px-2.5 py-1 text-[11px] text-text-muted sm:inline">Datos de ejemplo</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent"><Bot size={13} /> Gerente de Ventas IA activo</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-2.5 text-sm">
        <div className="tabs" role="tablist">
          {(['tabla', 'tablero'] as const).map((v) => <button key={v} role="tab" aria-selected={vista === v} onClick={() => setVista(v)} className="tab capitalize">{v}</button>)}
        </div>
        <p className="text-text-muted">En proceso <b className="text-accent">{usd(enProceso)}</b>{ganado > 0 && <> · ganado {usd(ganado)}</>}</p>
      </div>

      {vista === 'tabla' ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="text-[11px] uppercase tracking-wider text-text-muted">{['Cliente', 'Etapa', 'Valor', 'Responsable', 'Probabilidad', 'Siguiente paso'].map((h) => <th key={h} className="px-5 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {filas.map((f) => {
                const cambia = f.id === 'a' && paso === 3
                return (
                  <tr key={f.id} className={`border-t border-border transition-colors duration-700 ${cambia ? 'bg-accent/10' : ''}`}>
                    <td className="px-5 py-3"><span className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-xs font-bold text-accent">{f.inicial}</span><b className="text-text">{f.nombre}</b></span></td>
                    <td className="px-5 py-3"><span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors duration-500 ${cambia ? 'border-accent text-accent' : 'border-border text-text'}`}><i className="h-1.5 w-1.5 rounded-full bg-accent" />{f.etapa}</span></td>
                    <td className="px-5 py-3 tabular-nums text-text">{usd(f.valor)}</td>
                    <td className="px-5 py-3 text-text-muted">{f.dueño}</td>
                    <td className="px-5 py-3"><span className="flex items-center gap-2"><span className="h-1.5 w-20 overflow-hidden rounded-full bg-border"><span className="block h-full rounded-full bg-accent transition-all duration-1000" style={{ width: `${f.prob}%` }} /></span><span className="text-xs tabular-nums text-text-muted">{f.prob}%</span></span></td>
                    <td className="px-5 py-3 text-text-muted">{f.sig}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-3 overflow-x-auto p-5 [grid-template-columns:repeat(4,minmax(150px,1fr))]">
          {['Calificado', 'Cotizado', 'Visita agendada', 'Negociación'].map((col) => (
            <div key={col} className="rounded-2xl border border-border bg-surface-alt p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">{col}</p>
              <div className="space-y-2">{filas.filter((f) => f.etapa === col).map((f) => <div key={f.id} className="rounded-xl border border-border bg-surface p-3 text-sm"><b className="text-text">{f.nombre}</b><p className="text-xs text-text-muted">{usd(f.valor)} · {f.prob}%</p></div>)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Paleta del gerente */}
      <div className={`absolute inset-x-4 bottom-4 mx-auto max-w-md rounded-2xl border border-border bg-surface/95 p-2 shadow-2xl backdrop-blur transition-all duration-500 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 ${paso >= 1 && paso <= 2 ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}>
        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5 text-sm"><CommandIcon size={15} className="text-accent" /><span className="text-text">{FRASE.slice(0, letras)}<i className="ml-0.5 inline-block h-4 w-px animate-pulse bg-accent align-middle" /></span></div>
        <div className={`m-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${paso === 2 ? 'bg-accent/15 text-text' : 'text-text-muted'}`}><Search size={14} /> Mover a Familia Andrade → Visita agendada<kbd className="ml-auto rounded border border-border px-1.5 text-[10px]">↵</kbd></div>
      </div>

      {/* Aviso de lo ejecutado */}
      <div className={`absolute right-4 top-24 max-w-[260px] rounded-2xl border border-accent/40 bg-surface/95 p-3 text-xs shadow-xl backdrop-blur transition-all duration-500 ${paso === 3 ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'}`}>
        <p className="flex items-center gap-1.5 font-semibold text-accent"><Check size={14} /> Hecho por el Gerente de Ventas IA</p>
        <p className="mt-1 text-text-muted">Movió a Familia Andrade de Calificado a Visita agendada y lo dejó anotado en su historial.</p>
      </div>
    </div>
  )
}
