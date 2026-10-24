'use client'

// Rejilla tipo «bento» con scroll vertical: cada tarjeta conserva la proporción real de su video y se acomoda para no dejar huecos.
// Columnas fijas según el ancho; un video ancho ocupa 2 columnas, uno cuadrado o vertical ocupa 1 y es más alto. `dense` rellena los huecos con las tarjetas siguientes.
import { useEffect, useRef, useState, type ReactNode } from 'react'

const GAP = 8
const FILA = 8        // alto de una «fila» de la rejilla (px); cada tarjeta ocupa las filas que necesita
const INFO = 62       // alto del texto bajo el video

export interface TamanioBento { w?: number; h?: number }

export function spanColumnas(t: TamanioBento, columnas: number): number {
  const a = t.w && t.h ? t.w / t.h : 16 / 9
  return a >= 1.4 && columnas >= 4 ? 2 : 1
}

export function Bento<T extends TamanioBento>({ items, altoMax = 560, hijo }: { items: T[]; altoMax?: number; hijo: (it: T, ancho: number, alto: number) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(900)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => setAncho(el.clientWidth || 900)
    medir()
    const o = new ResizeObserver(medir)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  const columnas = ancho < 700 ? 2 : 4   // 2 o 4 columnas: con 3 el empaquetado dejaba ≈ 22 % de huecos (simulado con el catálogo real); con 2 o 4, ≈ 1–7 %
  const colW = (ancho - GAP * (columnas - 1)) / columnas
  return (
    <div ref={ref} className="min-w-0 max-w-full overflow-y-auto overflow-x-hidden rounded-lg" style={{ maxHeight: altoMax }}>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))`, gridAutoRows: FILA, gridAutoFlow: 'dense', gap: GAP }}>
        {items.map((it, i) => {
          const cs = spanColumnas(it, columnas)
          const anchoTarjeta = colW * cs + GAP * (cs - 1)
          const aspecto = it.w && it.h ? it.w / it.h : 16 / 9
          const alto = anchoTarjeta / aspecto + INFO
          const filas = Math.ceil((alto + GAP) / (FILA + GAP))
          return (
            <div key={i} className="min-w-0 overflow-hidden" style={{ gridColumn: `span ${cs}`, gridRow: `span ${filas}` }}>
              {hijo(it, anchoTarjeta, alto)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
