'use client'

// Etiqueta (ads / orgánico) y cuenta a la que pertenece una pieza (2026-10-30). Lo usan el formulario de encargo y la tarjeta de cada reel.
import Ayuda from '@/components/Ayuda'
import { ETIQUETAS_CONTENIDO, type EtiquetaContenido } from '@/lib/marketing/etiquetas'
import { MAX_CUENTAS_EXTRA, alternarCuentaExtra } from '@/lib/marketing/cuentas-extra'

export interface CuentaContenido { ig_id: string; usuario: string; nombre: string; pagina_id: string; /** false = la cuenta no tiene su ficha de marca en la Biblioteca */ con_ficha?: boolean }

export function EtiquetasContenido({ etiquetas, cuenta, cuentas, alCambiar, deshabilitado, extras }: {
  etiquetas: string[]; cuenta: string; cuentas: CuentaContenido[]; deshabilitado?: boolean
  /** Cuentas adicionales (ids de Instagram) a las que también se sube una copia. Si no se pasa, el selector no aparece. */
  extras?: string[]
  alCambiar: (c: { etiquetas?: EtiquetaContenido[]; cuenta_ig?: string; pagina_id?: string; cuentas_extra?: string[] }) => void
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
        {cuentas.map((c) => <option key={c.ig_id} value={c.ig_id}>@{c.usuario}{c.con_ficha === false ? ' (sin ficha)' : ''}</option>)}
      </select>
      <Ayuda termino="cuenta_contenido" />
      {extras !== undefined && (
        <>
          <details className="relative">
            <summary className={`cursor-pointer select-none rounded-full border border-border bg-white px-2 py-0.5 text-[10px] text-text-muted hover:border-accent ${deshabilitado ? 'pointer-events-none opacity-50' : ''}`}>
              También subir a{extras.length ? ` (${extras.length})` : ''}
            </summary>
            <div className="absolute z-20 mt-1 w-64 space-y-1 rounded-lg border border-border bg-white p-2 text-[11px] shadow-lg">
              {!cuenta ? <p className="text-text-muted">Elige primero la cuenta principal: da la marca al reel.</p> : (
                <>
                  <p className="text-text-muted">Cada cuenta recibe una copia cuando sale la principal, si el reel puede salir por su marca (hasta {MAX_CUENTAS_EXTRA}).</p>
                  {cuentas.filter((c) => c.ig_id !== cuenta).map((c) => (
                    <label key={c.ig_id} className={`flex items-center gap-1.5 ${c.con_ficha === false ? 'opacity-50' : ''}`}
                      title={c.con_ficha === false ? 'Esta cuenta no tiene su ficha de marca en la Biblioteca: créala en Marketing → Biblioteca → Marca para poder subir por ella.' : undefined}>
                      <input type="checkbox" checked={extras.includes(c.ig_id)} disabled={deshabilitado || c.con_ficha === false}
                        onChange={() => alCambiar({ cuentas_extra: alternarCuentaExtra(extras, c.ig_id, cuenta) })} />
                      <span>@{c.usuario}{c.con_ficha === false ? ' · sin ficha de marca' : ''}</span>
                    </label>
                  ))}
                  {cuentas.filter((c) => c.ig_id !== cuenta).length === 0 && <p className="text-text-muted">No hay otras cuentas conectadas.</p>}
                </>
              )}
            </div>
          </details>
          <Ayuda termino="cuentas_extra" />
        </>
      )}
    </div>
  )
}
