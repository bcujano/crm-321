'use client'

// Selector de ciudad de la calculadora: reemplaza al <select> nativo. Un botón grande con la ciudad elegida y, al
// abrirlo, un panel con buscador y las ciudades agrupadas por zona, cada una con su ocupación y tarifa medidas.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, MapPin, Search } from 'lucide-react'

export type OpcionCiudad = { id: string; label: string; zona: string; detalle: string | null }

const CARBON = '#23212c', CALENDULA = '#fcbd1c'
const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export default function ElegirCiudad({ opciones, valor, onCambiar }: { opciones: OpcionCiudad[]; valor: string; onCambiar: (id: string) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [q, setQ] = useState('')
  const caja = useRef<HTMLDivElement>(null)
  const buscar = useRef<HTMLInputElement>(null)
  const sel = opciones.find((o) => o.id === valor)

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false) }
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    // En pantallas táctiles no se abre el teclado solo: tapa la lista.
    if (window.matchMedia('(pointer: fine)').matches) buscar.current?.focus()
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', tecla) }
  }, [abierto])

  const grupos = useMemo(() => {
    const t = sinTildes(q.trim())
    const filtradas = opciones.filter((o) => !t || sinTildes(`${o.label} ${o.zona}`).includes(t))
    const m = new Map<string, OpcionCiudad[]>()
    for (const o of filtradas) m.set(o.zona || 'Otras', [...(m.get(o.zona || 'Otras') || []), o])
    return [...m.entries()]
  }, [opciones, q])

  const elegir = (id: string) => { onCambiar(id); setAbierto(false); setQ('') }

  return (
    <div ref={caja} className="relative">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-haspopup="listbox" aria-expanded={abierto}
        className="group flex w-full items-center gap-4 rounded-[20px] border bg-white px-5 py-4 text-left shadow-[0_1px_0_rgba(35,33,44,.04)] transition-all hover:shadow-[0_10px_30px_rgba(35,33,44,.10)]"
        style={{ borderColor: abierto ? CARBON : 'rgba(35,33,44,.18)' }}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: CALENDULA }}><MapPin size={20} color={CARBON} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[20px] font-normal tracking-[-0.01em]">{sel?.label || 'Elige la ciudad'}</span>
          <span className="block truncate text-[13px] font-normal opacity-65">{[sel?.zona, sel?.detalle].filter(Boolean).join(' · ') || 'Toca para elegir'}</span>
        </span>
        <ChevronDown size={20} className="shrink-0 transition-transform duration-300" style={{ transform: abierto ? 'rotate(180deg)' : 'none' }} />
      </button>

      <div role="listbox" aria-label="Ciudades"
        className="absolute left-0 right-0 z-30 mt-2 origin-top overflow-hidden rounded-[20px] border bg-white shadow-[0_24px_60px_rgba(35,33,44,.22)] transition-all duration-300"
        style={{ borderColor: 'rgba(35,33,44,.12)', opacity: abierto ? 1 : 0, transform: abierto ? 'none' : 'translateY(-8px) scale(.98)', pointerEvents: abierto ? 'auto' : 'none', visibility: abierto ? 'visible' : 'hidden' }}>
        <label className="flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: 'rgba(35,33,44,.08)' }}>
          <Search size={16} className="opacity-50" />
          <input ref={buscar} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca una ciudad o una zona" className="w-full bg-transparent text-[16px] font-normal outline-none placeholder:opacity-50" />
        </label>
        <div className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain py-2" data-lenis-prevent>
          {!grupos.length && <p className="px-5 py-4 text-[15px] font-normal opacity-60">Ninguna ciudad con ese nombre. Elige «Otra ciudad».</p>}
          {grupos.map(([zona, ops]) => (
            <div key={zona} className="px-2 pb-1">
              <p className="px-3 pb-1 pt-3 text-[11px] font-normal uppercase tracking-[0.08em] opacity-50">{zona}</p>
              {ops.map((o) => {
                const on = o.id === valor
                return (
                  <button key={o.id} type="button" role="option" aria-selected={on} onClick={() => elegir(o.id)}
                    className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left transition-colors hover:bg-[#f6f1e6]"
                    style={on ? { background: '#f2ecdf' } : undefined}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-normal">{o.label}</span>
                      {o.detalle && <span className="block truncate text-[12px] font-normal opacity-60">{o.detalle}</span>}
                    </span>
                    {on && <Check size={18} color="#006434" />}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
