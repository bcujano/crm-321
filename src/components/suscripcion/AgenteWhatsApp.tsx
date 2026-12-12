'use client'

// «Agente de WhatsApp» (Configuración, plan Leyenda): instalación única de $120 con TU número y TU Meta. La mensualidad ya cubre el soporte; la cuenta de Meta es de la
// empresa y los errores de Meta los gestiona ella con Meta. Plan Empresas: viene incluido y lo instala el equipo.
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'

interface Sol { numero: string; nombre_negocio: string; phone_number_id: string; waba_id: string; tiene_token: boolean; estado: string }
interface Estado { plataforma?: boolean; puede?: boolean; motivo?: string; precio?: number; formas?: string[]; solicitud?: Sol | null }
const FORMA: Record<string, string> = { payphone: 'Tarjeta (PayPhone)', transferencia: 'Transferencia' }
const ESTADO: Record<string, string> = { por_pagar: 'Falta pagar la instalación', pagada: 'Pagada: nuestro equipo la instala con tus datos', instalando: 'Instalando', activa: 'Activa' }

export default function AgenteWhatsApp() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<Estado | null>(null)
  const [v, setV] = useState({ numero: '', nombre_negocio: '', phone_number_id: '', waba_id: '', token: '' })
  const [forma, setForma] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    const r = await fetch('/api/suscripcion/whatsapp', { headers: await getAuthHeaders() }).catch(() => null)
    if (!r?.ok) return
    const j: Estado = await r.json(); setD(j)
    if (j.solicitud) setV((x) => ({ ...x, numero: j.solicitud!.numero, nombre_negocio: j.solicitud!.nombre_negocio, phone_number_id: j.solicitud!.phone_number_id, waba_id: j.solicitud!.waba_id }))
    setForma((f) => f || j.formas?.[0] || '')
  }, [])
  useEffect(() => { void cargar() }, [cargar])
  if (!d || d.plataforma) return null

  async function enviar() {
    setTrabajando(true); setError(null)
    try {
      const r = await fetch('/api/suscripcion/whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify({ ...v, forma }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo completar.'); return }
      if (j.paso?.url) { window.location.href = j.paso.url; return }
      setV((x) => ({ ...x, token: '' })); await cargar()
    } finally { setTrabajando(false) }
  }

  const campo = 'w-full rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm'
  const sol = d.solicitud
  return (
    <section id="whatsapp" className="mt-6 rounded-2xl border border-border bg-surface p-5">
      <h2 className="flex items-center gap-2 font-semibold text-text"><MessageCircle size={16} className="text-accent" />Agente de WhatsApp con tu número</h2>
      <p className="mt-1 text-sm text-text-muted">Un agente que contesta, califica y da seguimiento a tus leads por tu propio WhatsApp. Instalación única de <b className="text-text">${d.precio ?? 120}</b>; el soporte lo cubre tu mensualidad. Tu cuenta de Meta es tuya: tú la administras y, si Meta da un error, lo resuelves con Meta.</p>
      {!d.puede && <p className="mt-3 rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm text-text-muted">{d.motivo}</p>}
      {sol && <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 size={15} />{ESTADO[sol.estado] || sol.estado} · {sol.numero}</p>}
      {d.puede && isAdmin && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block font-medium text-text">WhatsApp Business (con código de país)</span><input className={campo} value={v.numero} onChange={(e) => setV({ ...v, numero: e.target.value })} placeholder="593985663057" inputMode="numeric" /></label>
          <label className="text-sm"><span className="mb-1 block font-medium text-text">Nombre de tu negocio</span><input className={campo} value={v.nombre_negocio} onChange={(e) => setV({ ...v, nombre_negocio: e.target.value })} /></label>
          <label className="text-sm"><span className="mb-1 block font-medium text-text">Identificador del número (Meta)</span><input className={campo} value={v.phone_number_id} onChange={(e) => setV({ ...v, phone_number_id: e.target.value })} placeholder="Opcional ahora; lo completamos contigo" inputMode="numeric" /></label>
          <label className="text-sm"><span className="mb-1 block font-medium text-text">Identificador de la cuenta de WhatsApp Business</span><input className={campo} value={v.waba_id} onChange={(e) => setV({ ...v, waba_id: e.target.value })} placeholder="Opcional ahora" inputMode="numeric" /></label>
          <label className="sm:col-span-2 text-sm"><span className="mb-1 block font-medium text-text">Token permanente de tu Meta{sol?.tiene_token ? ' (ya guardado; déjalo vacío para conservarlo)' : ' (opcional ahora)'}</span><input type="password" autoComplete="off" className={campo} value={v.token} onChange={(e) => setV({ ...v, token: e.target.value })} /></label>
          {(!sol || sol.estado === 'por_pagar') && d.formas && d.formas.length > 0 && (
            <div className="sm:col-span-2 flex flex-wrap gap-2 text-sm">{d.formas.map((f) => <button key={f} type="button" onClick={() => setForma(f)} className={`btn ${forma === f ? 'btn-primario' : 'btn-borde'}`}>{FORMA[f] || f}</button>)}</div>
          )}
          <div className="sm:col-span-2"><button disabled={trabajando} onClick={enviar} className="btn btn-primario">{trabajando && <Loader2 size={14} className="animate-spin" />}{!sol || sol.estado === 'por_pagar' ? `Pagar instalación · $${d.precio ?? 120}` : 'Guardar cambios'}</button></div>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  )
}
