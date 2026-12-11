'use client'

// VISTA PREVIA de una pantalla que el plan todavía no abre: se puede ver y explorar qué hace (y recorrer las demás pantallas del módulo),
// pero no usarla. Genera deseo de mejorar sin abrir datos ni gastos de la plataforma.
import Link from 'next/link'
import { ArrowRight, Check, Lock } from 'lucide-react'
import { pantallaDe, hermanas, type PantallaModulo, type TipoMaqueta } from '@/lib/suscripciones/catalogo-modulos'
import { ETIQUETA_MODULO, planQueIncluye, type Modulo } from '@/lib/suscripciones/reglas'

const COLOR: Record<Modulo, string> = { ventas: '#6366f1', mercado: '#38bdf8', operacion: '#34d399', marketing: '#f472b6', municipio: '#22d3ee', agente: '#a78bfa' }
const Barra = ({ w, c, d = 0 }: { w: string; c: string; d?: number }) => <i className="block h-2.5 rounded-full" style={{ width: w, background: c + '55', animation: `llenar 4.5s ${d}s ease-in-out infinite`, transformOrigin: 'left' }} />

function Maqueta({ tipo, c }: { tipo: TipoMaqueta; c: string }) {
  if (tipo === 'tabla') return (
    <div className="space-y-2.5">
      <div className="flex gap-2">{[60, 80, 50].map((w, i) => <span key={i} className="h-7 rounded-lg border border-border bg-surface-alt" style={{ width: w }} />)}</div>
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="grid grid-cols-[1.4fr_1fr_1fr_.6fr] items-center gap-4 rounded-xl border border-border bg-surface-alt px-4 py-3"><Barra w="80%" c={c} d={i * 0.2} /><Barra w="60%" c={c} d={i * 0.2} /><Barra w="70%" c={c} d={i * 0.2} /><span className="h-5 w-12 rounded-full" style={{ background: c + '33' }} /></div>)}
    </div>
  )
  if (tipo === 'grafico') return (
    <div className="grid gap-3 sm:grid-cols-3">
      {[0, 1, 2].map((k) => <div key={k} className="rounded-xl border border-border bg-surface-alt p-3"><Barra w="40%" c={c} /><p className="mt-2 h-5 w-16 rounded" style={{ background: c + '44' }} /></div>)}
      <div className="rounded-xl border border-border bg-surface-alt p-4 sm:col-span-3">
        <svg viewBox="0 0 300 90" className="h-32 w-full" aria-hidden><defs><linearGradient id={`g${c.slice(1)}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".4" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
          {[20, 40, 60, 80].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} className="stroke-border" strokeWidth="1" />)}
          <path d="M0 70 L40 58 L80 64 L120 40 L160 46 L200 24 L240 30 L300 12 L300 90 L0 90Z" fill={`url(#g${c.slice(1)})`} /><path d="M0 70 L40 58 L80 64 L120 40 L160 46 L200 24 L240 30 L300 12" fill="none" stroke={c} strokeWidth="2.5" strokeDasharray="400" style={{ animation: 'trazo 4s ease-in-out infinite' }} /></svg>
      </div>
    </div>
  )
  if (tipo === 'tarjetas') return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="overflow-hidden rounded-xl border border-border bg-surface-alt"><div className="h-20" style={{ background: `linear-gradient(135deg, ${c}44, transparent)` }} /><div className="space-y-2 p-3"><Barra w="75%" c={c} d={i * 0.15} /><Barra w="50%" c={c} d={i * 0.15} /></div></div>)}
    </div>
  )
  if (tipo === 'mapa') return (
    <svg viewBox="0 0 300 150" className="w-full rounded-xl border border-border bg-surface-alt" aria-hidden>
      {[[10, 14, 70, 52], [86, 14, 64, 38], [86, 58, 64, 44], [10, 74, 70, 50], [160, 14, 70, 60], [160, 80, 70, 40], [240, 14, 50, 110]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="5" className="stroke-border" fill={c + '1a'} strokeWidth="1" style={{ animation: `lote 7s ${i * 0.9}s infinite` }} />)}
      {[[45, 40], [118, 33], [195, 50], [265, 60]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="4" fill={c} /><circle cx={x} cy={y} r="4" fill="none" stroke={c} style={{ transformOrigin: `${x}px ${y}px`, animation: `pulso 2.4s ${i * 0.6}s infinite` }} /></g>)}
    </svg>
  )
  return (
    <div className="space-y-3 text-sm">
      <div className="ml-auto h-9 w-2/3 rounded-2xl" style={{ background: c + '55' }} />
      <div className="space-y-2 rounded-2xl border border-border bg-surface-alt p-4"><Barra w="90%" c={c} /><Barra w="70%" c={c} d={0.3} /><Barra w="80%" c={c} d={0.6} /></div>
      <div className="ml-auto h-9 w-1/2 rounded-2xl" style={{ background: c + '55' }} />
    </div>
  )
}

export default function VistaPrevia({ pathname }: { pathname: string }) {
  const p: PantallaModulo | null = pantallaDe(pathname)
  if (!p) return null
  const c = COLOR[p.modulo]
  const plan = planQueIncluye(p.modulo)
  return (
    <div className="mx-auto max-w-5xl pb-16">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3" style={{ borderColor: c + '66', background: c + '14' }}>
        <p className="flex items-center gap-2 text-sm text-text"><Lock size={15} style={{ color: c }} /><b>Vista previa</b> · {ETIQUETA_MODULO[p.modulo]} se abre con el plan <b>{plan}</b>. Puedes explorar todo; se activa al mejorar.</p>
        <Link href="/suscripcion#planes" className="btn btn-primario !min-h-9 text-sm">Mejorar mi plan <ArrowRight size={15} /></Link>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {hermanas(p).map((h) => <Link key={h.ruta} href={h.ruta} className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${h.ruta === p.ruta ? 'font-semibold text-white' : 'border-border text-text-muted hover:text-text'}`} style={h.ruta === p.ruta ? { background: c, borderColor: c } : undefined}>{h.titulo}</Link>)}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="eyebrow">{ETIQUETA_MODULO[p.modulo]}</p>
          <h1 className="mt-2 font-display text-3xl text-text sm:text-4xl">{p.titulo}</h1>
          <p className="mt-3 text-base leading-relaxed text-text-muted">{p.resumen}</p>
          <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-text-muted">Qué puedes hacer aquí</p>
          <ul className="mt-3 space-y-2.5 text-sm text-text">{p.hace.map((h) => <li key={h} className="flex gap-2.5"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ background: c + '2e', color: c }}><Check size={12} /></span>{h}</li>)}</ul>
          <Link href="/suscripcion#planes" className="btn btn-primario mt-7">Abrir {ETIQUETA_MODULO[p.modulo]} con el plan {plan}</Link>
        </div>
        <div className="relative overflow-hidden rounded-3xl border bg-surface p-5" style={{ borderColor: c + '55' }}>
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl" style={{ background: c + '44' }} />
          <span className="absolute right-4 top-3 z-10 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] text-text-muted">Así se ve (ejemplo)</span>
          <div className="relative mt-5 select-none opacity-90"><Maqueta tipo={p.tipo} c={c} /></div>
        </div>
      </div>
    </div>
  )
}
