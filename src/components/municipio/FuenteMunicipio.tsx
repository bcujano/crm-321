'use client'

// Sello de origen y frescura. Va en toda pantalla que muestre datos del Municipio:
// de qué capa salió, para qué periodo rige y cuándo se consultó. Así nunca se lee un dato viejo
// creyendo que es de hoy.
import { Landmark } from 'lucide-react'

export default function FuenteMunicipio({ fuente, extra }: { fuente?: { nombre?: string; vigencia?: string; consultado_en?: string } | null; extra?: string }) {
  if (!fuente) return null
  const cuando = fuente.consultado_en ? new Date(fuente.consultado_en) : null
  const hoy = cuando ? new Date().toDateString() === cuando.toDateString() : false
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-text-muted">
      <Landmark size={12} className="shrink-0" />
      <span>Municipio del Distrito Metropolitano de Quito · {fuente.nombre}</span>
      {fuente.vigencia && <span className="rounded bg-surface px-1.5 py-0.5 border border-border">vigencia {fuente.vigencia}</span>}
      {cuando && (
        <span className={hoy ? 'text-emerald-700' : 'text-amber-700'}>
          consultado {hoy ? 'hoy' : 'el ' + cuando.toLocaleDateString('es-EC')} a las {cuando.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}
        </span>
      )}
      {extra && <span>{extra}</span>}
    </p>
  )
}
