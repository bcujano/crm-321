import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

// Piezas de interfaz del estilo moderno del CRM (misma paleta: primary, accent, border, surface).

/** Encabezado de página: fecha o contexto arriba, título en serif y acciones a la derecha. */
export function PageHeader({ eyebrow, title, subtitle, actions }: {
  eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="font-display text-3xl sm:text-[2.1rem] leading-tight text-text">{title}</h1>
        {subtitle && <p className="text-sm text-text-muted mt-1.5 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Indicador grande con etiqueta en mayúsculas y variación opcional (▲ verde / ▼ roja). */
export function Kpi({ label, value, hint, delta, tone, big = false, icon }: {
  label: string; value: ReactNode; hint?: ReactNode; delta?: number | null; tone?: string; big?: boolean; icon?: ReactNode
}) {
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="eyebrow">{label}</p>
        {icon}
      </div>
      <p className={`${big ? 'text-4xl' : 'text-[1.75rem]'} font-semibold tracking-tight mt-2 tabular-nums ${tone || ''}`}>{value}</p>
      {(hint || (delta !== undefined && delta !== null)) && (
        <p className="text-xs text-text-muted mt-1.5 flex items-center gap-1.5 flex-wrap">
          {delta !== undefined && delta !== null && (
            <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${delta >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
              {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(delta).toFixed(1)}%
            </span>
          )}
          {hint}
        </p>
      )}
    </div>
  )
}

/** Selector tipo píldora (1M · 6M · 1A · Todo). */
export function Pills<T extends string>({ items, value, onChange }: {
  items: { id: T; label: string }[]; value: T; onChange: (v: T) => void
}) {
  return (
    <div className="inline-flex rounded-full border border-border bg-white p-0.5">
      {items.map((i) => (
        <button key={i.id} onClick={() => onChange(i.id)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${value === i.id ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text'}`}>
          {i.label}
        </button>
      ))}
    </div>
  )
}

/** Saludo según la hora de Ecuador. */
export function saludo(nombre?: string | null) {
  const h = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Guayaquil', hour: 'numeric', hour12: false }))
  const parte = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
  return nombre ? `${parte}, ${nombre.split(' ')[0]}` : parte
}
