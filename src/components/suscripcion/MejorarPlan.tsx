'use client'

// MEJORAR MI PLAN: del demo gratis (o de un pago pendiente) a un plan de pago. El plan nuevo se abre al confirmarse el primer pago.
import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'
import { ETIQUETA_MODULO, type Modulo } from '@/lib/suscripciones/reglas'

interface Plan { codigo: string; nombre: string; descripcion: string; caracteristicas: string[]; precio_mensual: number; precio_anual: number | null; ahorro_anual: number; modulos: Modulo[]; proximamente: boolean; es_demo: boolean }
const usd = (n: number) => '$' + n.toLocaleString('es-EC', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
const FORMA: Record<string, string> = { paypal: 'PayPal (automático)', payphone: 'Tarjeta (PayPhone)', transferencia: 'Transferencia' }

export default function MejorarPlan({ planActual }: { planActual?: string }) {
  const [planes, setPlanes] = useState<Plan[]>([])
  const [formas, setFormas] = useState<string[]>([])
  const [forma, setForma] = useState('')
  const [periodo, setPeriodo] = useState<'mensual' | 'anual'>('mensual')
  const [trabajando, setTrabajando] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/publico/saas/planes').then((r) => r.json()).then((j) => { setPlanes((j.planes || []).filter((p: Plan) => !p.es_demo)); setFormas(j.formas || []); setForma((f) => f || j.formas?.[0] || '') }).catch(() => undefined)
  }, [])

  async function elegir(p: Plan) {
    setError(null); setTrabajando(p.codigo)
    try {
      const r = await fetch('/api/suscripcion', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify({ accion: 'mejorar', plan: p.codigo, periodo, forma }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo cambiar tu plan.'); return }
      if (j.paso?.url) window.location.href = j.paso.url
    } finally { setTrabajando(null) }
  }

  if (!planes.length) return null
  return (
    <section id="planes" className="mt-8 scroll-mt-4 rounded-2xl border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-text">Mejora tu plan{planActual ? ` (hoy: ${planActual})` : ''}</h2>
        <div className="tabs" role="tablist">
          {(['mensual', 'anual'] as const).map((x) => <button key={x} role="tab" aria-selected={periodo === x} onClick={() => setPeriodo(x)} className="tab">{x === 'mensual' ? 'Mensual' : 'Anual'}</button>)}
        </div>
      </div>
      {formas.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {formas.map((f) => <button key={f} onClick={() => setForma(f)} className={`btn ${forma === f ? 'btn-primario' : 'btn-borde'}`}>{FORMA[f] || f}</button>)}
        </div>
      )}
      {error && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4 md:grid-cols-3">
        {planes.map((p) => {
          const valor = periodo === 'anual' ? p.precio_anual : p.precio_mensual
          return (
            <div key={p.codigo} className="flex flex-col rounded-xl border border-border p-4">
              <h3 className="font-semibold text-text">{p.nombre}</h3>
              <p className="text-xs text-text-muted">{p.modulos.map((m) => ETIQUETA_MODULO[m]).join(' · ')}</p>
              <p className="mt-3 text-2xl font-bold text-text">{valor ? usd(valor) : '—'}<span className="text-xs font-normal text-text-muted"> / {periodo === 'anual' ? 'año' : 'mes'}</span></p>
              {periodo === 'anual' && p.ahorro_anual > 0 && <p className="text-xs text-emerald-700">Ahorras {usd(p.ahorro_anual)}</p>}
              <ul className="mt-3 flex-1 space-y-1 text-xs text-text">{p.caracteristicas.slice(0, 5).map((c) => <li key={c} className="flex gap-1.5"><Check size={12} className="mt-0.5 shrink-0 text-accent" />{c}</li>)}</ul>
              {p.proximamente
                ? <p className="mt-4 text-center text-xs text-text-muted">Muy pronto</p>
                : <button disabled={!!trabajando || !valor || !forma} onClick={() => elegir(p)} className="btn btn-primario mt-4">{trabajando === p.codigo ? <Loader2 className="animate-spin" size={16} /> : 'Elegir este plan'}</button>}
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-text-muted">Sigues con todos tus datos. El plan nuevo se abre en cuanto se confirma el pago.</p>
    </section>
  )
}
