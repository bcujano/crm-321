'use client'

// Etiqueta (ads / orgánico) y cuenta a la que pertenece una pieza (2026-10-30). Lo usan el formulario de encargo y la tarjeta de cada reel.
import Ayuda from '@/components/Ayuda'
import { ETIQUETAS_CONTENIDO, type EtiquetaContenido } from '@/lib/marketing/etiquetas'

export interface CuentaContenido { ig_id: string; usuario: string; nombre: string; pagina_id: string }

export function EtiquetasContenido({ etiquetas, cuenta, cuentas, alCambiar, deshabilitado }: {
  etiquetas: string[]; cuenta: string; cuentas: CuentaContenido[]; deshabilitado?: boolean
  alCambiar: (c: { etiquetas?: EtiquetaContenido[]; cuenta_ig?: string; pagina_id?: string }) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {ETIQUETAS_CONTENIDO.map((e) => {
        const activa = etiquetas.includes(e.id)
        return (
          <button key={e.id} type="button" disabled={deshabilitado} aria-pressed={activa}
            onClick={() => alCambiar({ etiquetas: activa ? [] : [e.id] })}
            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide disabled:opacity-50 ${activa ? e.clase : 'border-border bg-white text-text-muted hover:border-accent'}`}>
            {e.nombre}
          </button>
        )
      })}
      <Ayuda termino="etiqueta_pieza" />
      <select disabled={deshabilitado} value={cuenta} aria-label="Cuenta del contenido"
        onChange={(ev) => alCambiar({ cuenta_ig: ev.target.value, pagina_id: cuentas.find((c) => c.ig_id === ev.target.value)?.pagina_id || '' })}
        className="max-w-[11rem] rounded-full border border-border bg-white px-2 py-0.5 text-[10px] text-text-muted disabled:opacity-50">
        <option value="">Cuenta: sin elegir</option>
        {cuentas.map((c) => <option key={c.ig_id} value={c.ig_id}>@{c.usuario}</option>)}
      </select>
      <Ayuda termino="cuenta_contenido" />
    </div>
  )
}
