'use client'

// Qué pide tu cartera: los leads por familia de producto, con los de prueba, los sin clasificar y los que
// llegaron con el mensaje automático de un anuncio. Byron pidió el 2026-09-27 que esta composición esté a
// la vista: es lo que dice si el CRM está midiendo al mercado o solo al último anuncio.
// La clasificación es la de `lib/clasificacion.ts`, calculada en el momento sobre todos los leads.
import { useMemo } from 'react'
import Link from 'next/link'
import type { Lead } from '@/types'
import { clasificacionDe, NOMBRE_FAMILIA, type Familia } from '@/lib/clasificacion'
import Ayuda from '@/components/Ayuda'

const COLOR: Partial<Record<Familia, string>> = {
  modular: 'bg-teal-600', vivienda: 'bg-sky-600', compraventa: 'bg-indigo-500', arriendo: 'bg-violet-500',
  remodelacion: 'bg-amber-500', servicios: 'bg-orange-500', servicios_ia: 'bg-pink-500', sin_clasificar: 'bg-gray-300',
}

export function ComposicionCartera({ leads, className = 'bg-white rounded-xl border border-border p-4 mb-4' }: { leads: Lead[]; className?: string }) {
  const d = useMemo(() => {
    const cuenta: Partial<Record<Familia, number>> = {}
    let prueba = 0, anuncio = 0
    for (const l of leads) {
      const c = clasificacionDe(l as never)
      if (c.es_prueba) { prueba++; continue }
      cuenta[c.familia] = (cuenta[c.familia] || 0) + 1
      if (c.vino_de_anuncio) anuncio++
    }
    const total = Object.values(cuenta).reduce((a, b) => a + (b || 0), 0)
    const filas = (Object.entries(cuenta) as [Familia, number][]).sort((a, b) =>
      a[0] === 'sin_clasificar' ? 1 : b[0] === 'sin_clasificar' ? -1 : b[1] - a[1])
    return { filas, total, prueba, anuncio }
  }, [leads])

  if (!d.total) return null
  const mayor = d.filas[0]
  const concentrada = mayor && mayor[0] !== 'sin_clasificar' && mayor[1] / d.total >= 0.7

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-sm font-medium flex items-center gap-1.5">
          Qué pide tu cartera <Ayuda termino="composicion_cartera" />
        </p>
        <Link href="/cruce?c=demanda-depurada" className="text-xs text-accent whitespace-nowrap">Ver demanda depurada →</Link>
      </div>

      <div className="flex h-2.5 rounded-full overflow-hidden bg-gray-100" aria-hidden>
        {d.filas.map(([f, n]) => (
          <div key={f} className={COLOR[f] || 'bg-gray-400'} style={{ width: `${(n / d.total) * 100}%` }} title={`${NOMBRE_FAMILIA[f]}: ${n}`} />
        ))}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs">
        {d.filas.map(([f, n]) => (
          <span key={f} className="inline-flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${COLOR[f] || 'bg-gray-400'}`} />
            {NOMBRE_FAMILIA[f]} <b className="tabular-nums">{n}</b>
            <span className="text-text-muted">({Math.round((n / d.total) * 100)} %)</span>
          </span>
        ))}
      </div>

      <p className="text-[11px] text-text-muted mt-2">
        {d.total} leads · {d.anuncio} llegaron con el mensaje automático de un anuncio
        {d.prueba ? ` · ${d.prueba} de prueba fuera de la cuenta` : ''}.
        {concentrada && <span className="text-amber-700"> Casi toda la cartera pide un solo producto: refleja lo que se anunció, no al mercado.</span>}
      </p>
    </div>
  )
}
