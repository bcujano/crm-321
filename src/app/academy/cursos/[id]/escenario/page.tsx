'use client'

// Modo escenario: las tarjetas del speaker, una por pantalla, con reloj. ← → o espacio cambian de tarjeta, T inicia o pausa el reloj,
// +/− el tamaño de letra, Esc sale. Solo las ve el speaker del curso y la dirección.
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'
import type { Tarjeta } from '@/lib/academy/tipos'

const mmss = (s: number) => `${s < 0 ? '−' : ''}${String(Math.floor(Math.abs(s) / 60)).padStart(2, '0')}:${String(Math.abs(s) % 60).padStart(2, '0')}`

export default function Escenario() {
  const { id } = useParams<{ id: string }>()
  const [t, setT] = useState<Tarjeta[] | null>(null)
  const [titulo, setTitulo] = useState('')
  const [i, setI] = useState(0)
  const [corre, setCorre] = useState(false)
  const [total, setTotal] = useState(0)          // segundos desde que empezó
  const [enTarjeta, setEnTarjeta] = useState(0)  // segundos en la tarjeta actual
  const [escala, setEscala] = useState(1)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([acaFetch<{ curso: { titulo: string } }>(`/api/academy/cursos/${id}`), acaFetch<{ material: { contenido: { tarjetas: Tarjeta[] } } | null }>(`/api/academy/cursos/${id}/materiales/tarjetas`)])
      .then(([c, m]) => { setTitulo(c.curso.titulo); setT(m.material?.contenido.tarjetas || []) }).catch((e) => setError(e.message))
  }, [id])

  useEffect(() => {
    if (!corre) return
    const h = setInterval(() => { setTotal((x) => x + 1); setEnTarjeta((x) => x + 1) }, 1000)
    return () => clearInterval(h)
  }, [corre])

  const n = t?.length || 0
  const ir = useCallback((d: number) => { setI((x) => { const y = Math.min(Math.max(0, x + d), Math.max(0, n - 1)); if (y !== x) setEnTarjeta(0); return y }) }, [n])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); ir(1) }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); ir(-1) }
      else if (e.key.toLowerCase() === 't') setCorre((v) => !v)
      else if (e.key === '+' || e.key === '=') setEscala((x) => Math.min(1.8, x + 0.1))
      else if (e.key === '-') setEscala((x) => Math.max(0.7, x - 0.1))
      else if (e.key === 'Escape') window.history.length > 1 ? window.history.back() : window.close()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [ir])

  if (error) return <div className="fixed inset-0 z-[100] bg-black text-white flex items-center justify-center p-8">{error}</div>
  if (!t) return <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center"><Loader2 className="animate-spin text-white" /></div>
  if (!n) return <div className="fixed inset-0 z-[100] bg-black text-white flex items-center justify-center p-8">Todavía no hay tarjetas para este curso.</div>

  const c = t[i]
  const planificado = t.slice(0, i + 1).reduce((a, x) => a + (Number(x.minutos) || 0) * 60, 0) // fin planificado de esta tarjeta
  const adelanto = planificado - (c.minutos || 0) * 60 // dónde debería ir al EMPEZAR esta tarjeta
  const restante = (c.minutos || 0) * 60 - enTarjeta
  const desfase = total - (adelanto + enTarjeta) // positivo = atrasado
  const colorTiempo = restante < 0 ? '#f87171' : restante < 60 ? '#fbbf24' : '#e5e7eb'

  return (
    <div className="fixed inset-0 z-[100] bg-[#0b0f1a] text-white overflow-y-auto select-none">
      <div className="sticky top-0 z-10 flex items-center gap-4 px-5 py-3 bg-[#0b0f1a]/95 border-b border-white/10 backdrop-blur">
        <span className="text-sm opacity-70 truncate flex-1">{titulo} · {c.modulo}</span>
        <button onClick={() => setCorre((v) => !v)} className="px-3 py-1.5 rounded-lg border border-white/25 text-sm tabular-nums">{corre ? '⏸' : '▶'} {mmss(total)}</button>
        <span className="text-sm tabular-nums" style={{ color: colorTiempo }}>Tarjeta: {mmss(restante)}</span>
        {corre && <span className="text-sm tabular-nums" style={{ color: Math.abs(desfase) < 120 ? '#86efac' : desfase > 0 ? '#f87171' : '#fbbf24' }}>{Math.abs(desfase) < 60 ? 'En hora' : desfase > 0 ? `Atrasado ${mmss(desfase)}` : `Adelantado ${mmss(-desfase)}`}</span>}
      </div>
      <div className="max-w-5xl mx-auto px-6 py-8" style={{ fontSize: `${escala}rem` }}>
        <p className="opacity-60 tracking-widest" style={{ fontSize: '.85em' }}>TARJETA {i + 1} DE {n} · {c.minutos} MIN</p>
        <h1 className="font-extrabold leading-tight mt-2" style={{ fontSize: '3em' }}>{c.titulo}</h1>
        {c.alerta && <p className="mt-4 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 px-4 py-3" style={{ fontSize: '1.1em' }}>⚠ {c.alerta}</p>}
        <ul className="mt-6 grid gap-3" style={{ fontSize: '1.9em', lineHeight: 1.2 }}>{c.puntos.map((p, k) => <li key={k} className="flex gap-3"><span className="text-orange-400 font-bold">●</span><span>{p}</span></li>)}</ul>
        <div className="mt-8 grid gap-4 sm:grid-cols-3" style={{ fontSize: '1.15em' }}>
          {c.frase && <div className="rounded-2xl bg-white/5 border border-white/10 p-4"><b className="block text-xs tracking-widest text-orange-300 mb-1">FRASE</b>{c.frase}</div>}
          {c.pregunta && <div className="rounded-2xl bg-white/5 border border-white/10 p-4"><b className="block text-xs tracking-widest text-orange-300 mb-1">PREGUNTA AL PÚBLICO</b>{c.pregunta}</div>}
          {c.transicion && <div className="rounded-2xl bg-white/5 border border-white/10 p-4"><b className="block text-xs tracking-widest text-orange-300 mb-1">PARA PASAR A LA SIGUIENTE</b>{c.transicion}</div>}
        </div>
      </div>
      <div className="sticky bottom-0 flex items-center justify-between gap-3 px-5 py-3 bg-[#0b0f1a]/95 border-t border-white/10">
        <button onClick={() => ir(-1)} disabled={i === 0} className="px-5 py-3 rounded-xl border border-white/25 disabled:opacity-30">← Anterior</button>
        <div className="flex gap-1 flex-wrap justify-center">{t.map((_, k) => <button key={k} onClick={() => { setI(k); setEnTarjeta(0) }} aria-label={`Tarjeta ${k + 1}`} className="w-2.5 h-2.5 rounded-full" style={{ background: k === i ? '#fb923c' : k < i ? '#ffffff66' : '#ffffff22' }} />)}</div>
        <button onClick={() => ir(1)} disabled={i === n - 1} className="px-5 py-3 rounded-xl bg-orange-500 font-semibold disabled:opacity-30">Siguiente →</button>
      </div>
    </div>
  )
}
