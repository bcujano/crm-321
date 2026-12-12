'use client'

// DOLORES → SOLUCIONES con capturas REALES del sistema (el demo público, datos de ejemplo). Se avanza solo cada pocos segundos, se pausa al tocar y
// cada solución nombra el plan que la abre. Lo que se ve son pantallas del sistema funcionando, no ilustraciones.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export interface Escena { id: string; dolor: string; solucion: string; detalle: string; plan: string; img: string; color: string }

/** Marco de navegador con la captura; cambia con un fundido. */
export function Marco({ escenas, activa, eager }: { escenas: Escena[]; activa: number; eager?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-[#0b0b0d] shadow-[0_40px_120px_-50px_rgba(255,106,26,0.55)]">
      <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#141416] px-3 py-2"><i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /><span className="ml-3 truncate rounded-md bg-white/5 px-3 py-0.5 text-[11px] text-white/50">aiuda. INMO · datos de ejemplo</span></div>
      <div className="relative aspect-[8/5] w-full">
        {escenas.map((e, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={e.id} src={`/sistema/${e.img}.webp`} alt={`Pantalla real de ${e.solucion}`} loading={eager && i === 0 ? 'eager' : 'lazy'} decoding="async"
            className={`absolute inset-0 h-full w-full object-cover object-left-top transition-all duration-700 ${i === activa ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0'}`} />
        ))}
      </div>
    </div>
  )
}

export default function Pantallas({ escenas, intervalo = 5200 }: { escenas: Escena[]; intervalo?: number }) {
  const [activa, setActiva] = useState(0)
  const [pausa, setPausa] = useState(false)
  const [vista, setVista] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => { const io = new IntersectionObserver(([e]) => setVista(e.isIntersecting), { threshold: 0.25 }); if (raiz.current) io.observe(raiz.current); return () => io.disconnect() }, [])
  useEffect(() => {
    if (pausa || !vista || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setActiva((a) => (a + 1) % escenas.length), intervalo)
    return () => window.clearTimeout(t)
  }, [activa, pausa, vista, escenas.length, intervalo])
  const e = escenas[activa]
  return (
    <div ref={raiz} className="grid items-start gap-6 lg:grid-cols-[1fr_1.35fr] lg:gap-10" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
      <div className="order-2 lg:order-1">
        <ul className="hidden gap-2 lg:grid">
          {escenas.map((x, i) => (
            <li key={x.id}>
              <button onClick={() => setActiva(i)} className={`relative w-full overflow-hidden rounded-2xl border p-4 text-left transition-all ${i === activa ? 'bg-surface' : 'border-border bg-transparent opacity-70 hover:opacity-100'}`} style={i === activa ? { borderColor: x.color + '88' } : undefined}>
                <span className="block text-sm font-semibold text-text">{x.dolor}</span>
                {i === activa && <span className="mt-2 block text-sm leading-relaxed text-text-muted"><b style={{ color: x.color }}>{x.solucion}.</b> {x.detalle}</span>}
                {i === activa && !pausa && <i key={activa + 'b'} className="absolute bottom-0 left-0 h-0.5 w-full origin-left" style={{ background: x.color, animation: `barra ${intervalo}ms linear forwards` }} />}
              </button>
            </li>
          ))}
        </ul>
        {/* En el celular: fichas deslizables y una sola solución a la vista */}
        <div className="lg:hidden">
          <div className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-3 [scrollbar-width:none]">
            {escenas.map((x, i) => <button key={x.id} onClick={() => setActiva(i)} className={`shrink-0 snap-start rounded-full border px-4 py-2 text-xs font-medium ${i === activa ? 'border-accent bg-accent text-white' : 'border-border text-text-muted'}`}>{x.solucion}</button>)}
          </div>
          <div className="rounded-2xl border border-border bg-surface p-4"><p className="text-sm font-semibold text-text">{e.dolor}</p><p className="mt-2 text-sm leading-relaxed text-text-muted"><b style={{ color: e.color }}>{e.solucion}.</b> {e.detalle}</p></div>
        </div>
        <p className="mt-3 hidden text-xs text-text-muted lg:block">Abre con: <b className="text-text">{e.plan}</b></p>
        <Link href="/demo" className="mt-4 hidden items-center gap-1.5 text-sm font-medium text-accent hover:underline lg:inline-flex">Explóralo tú mismo en el demo <ArrowRight size={14} /></Link>
      </div>
      <div className="order-1 lg:order-2"><Marco escenas={escenas} activa={activa} eager /></div>
    </div>
  )
}
