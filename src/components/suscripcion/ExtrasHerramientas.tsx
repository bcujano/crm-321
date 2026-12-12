'use client'

// HERRAMIENTAS SUELTAS: Básico y Pro activan solo lo que necesitan, por mes, según el valor de cada herramienta.
import { useCallback, useEffect, useState } from 'react'
import { Check, Loader2, Plus } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'
import { ETIQUETA_MODULO, type Modulo } from '@/lib/suscripciones/reglas'

interface Extra { codigo: string; nombre: string; descripcion: string; modulo: string; precio_mensual: number; estado: 'disponible' | 'pendiente' | 'activo' | 'vencido' | 'incluido'; proximo_cobro: string | null; cancelar_al_final: boolean; desde?: string }
interface Datos { puedeComprar: boolean; motivo: string; formas: string[]; extras: Extra[]; cupoReels?: { cupo: number; usados: number; quedan: number } | null }
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
const FORMA: Record<string, string> = { paypal: 'PayPal (cobro automático)', payphone: 'Tarjeta (PayPhone)', transferencia: 'Transferencia' }

export default function ExtrasHerramientas() {
  const [resaltar, setResaltar] = useState('')
  const [pagoPaypal, setPagoPaypal] = useState('')
  useEffect(() => { const q = new URLSearchParams(window.location.search); setResaltar(q.get('extra') || ''); setPagoPaypal(q.get('extra_pago') || '') }, [])
  const [d, setD] = useState<Datos | null>(null)
  const [forma, setForma] = useState('')
  const [trabajando, setTrabajando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    const r = await fetch('/api/suscripcion/extras', { headers: await getAuthHeaders() }).catch(() => null)
    const j = await r?.json().catch(() => null)
    if (j) { setD(j); setForma((f) => f || j.formas?.[0] || '') }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function accion(accion: 'comprar' | 'quitar', codigo: string) {
    setError(null); setTrabajando(codigo)
    try {
      const r = await fetch('/api/suscripcion/extras', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify({ accion, codigo, forma }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo completar.'); return }
      if (j.paso?.url) { window.location.href = j.paso.url; return }
      await cargar()
    } finally { setTrabajando(null) }
  }

  if (!d || !d.extras.length) return null
  const grupos = [...new Set(d.extras.map((e) => e.modulo))]
  return (
    <section id="herramientas" className="mt-8 scroll-mt-4 rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-semibold text-text">Suma solo la herramienta que necesitas</h2>
      <p className="mt-1 text-sm text-text-muted">Sin cambiar de plan: activa una herramienta por mes y la dejas cuando quieras. El precio sigue el valor de cada una, de $3 a $35 al mes.</p>
      {pagoPaypal === 'ok' && <p className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">Listo: PayPal confirmó tu herramienta y ya está activa. Se cobra sola cada mes.</p>}
      {pagoPaypal === 'pendiente' && <p className="mt-3 rounded-lg border border-border bg-surface-alt px-4 py-2 text-sm text-text-muted">PayPal todavía no confirma el pago. En unos minutos la herramienta se activa sola; si no, vuelve a intentarlo.</p>}
      {d.cupoReels && <p className="mt-3 rounded-lg border border-border bg-surface-alt px-4 py-2 text-sm text-text">Reels en la nube este mes: <b>{d.cupoReels.usados}</b> de <b>{d.cupoReels.cupo}</b> · te quedan <b>{d.cupoReels.quedan}</b>. Si necesitas más, activa el paquete de reels extra aquí abajo.</p>}
      {!d.puedeComprar && <p className="mt-3 rounded-lg border border-border bg-surface-alt px-4 py-2 text-sm text-text-muted">{d.motivo}</p>}
      {d.puedeComprar && d.formas.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">{d.formas.map((f) => <button key={f} onClick={() => setForma(f)} className={`btn ${forma === f ? 'btn-primario' : 'btn-borde'}`}>{FORMA[f] || f}</button>)}</div>
      )}
      {error && <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
      {grupos.map((g) => (
        <div key={g} className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">{g === 'empresas' ? 'Redes sociales (adicional, se instala con tu Meta)' : ETIQUETA_MODULO[g as Modulo] || g}</h3>
          <ul className="mt-2 grid gap-3 md:grid-cols-2">
            {d.extras.filter((e) => e.modulo === g).map((e) => (
              <li key={e.codigo} className={`flex flex-col rounded-xl border p-4 ${resaltar === e.codigo ? 'border-accent' : 'border-border'}`}>
                <div className="flex items-start justify-between gap-3"><b className="text-sm text-text">{e.nombre}</b><span className="shrink-0 text-sm font-semibold text-text">{usd(e.precio_mensual)}<span className="text-xs font-normal text-text-muted">/mes</span></span></div>
                <p className="mt-1 flex-1 text-xs text-text-muted">{e.descripcion}</p>
                <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                  {e.estado === 'incluido' && <span className="inline-flex items-center gap-1 text-emerald-500"><Check size={14} /> Incluida en tu plan</span>}
                  {e.estado === 'activo' && <><span className="inline-flex items-center gap-1 text-emerald-500"><Check size={14} /> Activa{e.proximo_cobro ? ` hasta ${e.proximo_cobro}` : ''}{e.cancelar_al_final ? ' · se quita al final' : ''}</span>{!e.cancelar_al_final && <button onClick={() => accion('quitar', e.codigo)} disabled={trabajando === e.codigo} className="text-text-muted underline">Quitar</button>}</>}
                  {e.estado === 'vencido' && <><span className="text-amber-500">Venció sin pago</span>{d.puedeComprar && <button onClick={() => accion('comprar', e.codigo)} disabled={trabajando === e.codigo} className="btn btn-primario !px-3 !py-1.5 !text-xs">Reactivar</button>}</>}
                  {e.estado === 'pendiente' && <><span className="text-amber-500">Falta el pago</span><button onClick={() => accion('comprar', e.codigo)} disabled={trabajando === e.codigo} className="btn btn-primario !px-3 !py-1.5 !text-xs">{trabajando === e.codigo ? <Loader2 size={12} className="animate-spin" /> : 'Pagar'}</button></>}
                  {e.estado === 'disponible' && e.desde && <span className="text-text-muted">Se activa desde el plan {e.desde}</span>}
                  {e.estado === 'disponible' && !e.desde && (d.puedeComprar
                    ? <button onClick={() => accion('comprar', e.codigo)} disabled={trabajando === e.codigo} className="btn btn-borde !px-3 !py-1.5 !text-xs">{trabajando === e.codigo ? <Loader2 size={12} className="animate-spin" /> : <><Plus size={12} /> Activar</>}</button>
                    : <span className="text-text-muted">Disponible con un plan de pago</span>)}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
