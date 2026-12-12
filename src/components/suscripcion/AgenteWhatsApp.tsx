'use client'

// «iAgente de WhatsApp» (Configuración, plan Leyenda): incluido en el plan. La empresa pide la instalación con su número y nuestro equipo la hace en 2 a 3 días,
// sobre la Meta y las herramientas de la plataforma (incluye una bandeja de conversaciones para su equipo). La versión donde la empresa conecta su propia Meta es «Próximamente».
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'

interface Sol { numero: string; nombre_negocio: string; notas: string; estado: string }
interface Estado { plataforma?: boolean; puede?: boolean; motivo?: string; solicitud?: Sol | null }
const ESTADO: Record<string, string> = { solicitada: 'Solicitada: nuestro equipo la instala en 2 a 3 días y te avisa', instalando: 'Instalándose ahora', activa: 'Activa', por_pagar: 'Solicitada', pagada: 'Solicitada: nuestro equipo la instala en 2 a 3 días' }

export default function AgenteWhatsApp() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<Estado | null>(null)
  const [v, setV] = useState({ numero: '', nombre_negocio: '', notas: '' })
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    const r = await fetch('/api/suscripcion/whatsapp', { headers: await getAuthHeaders() }).catch(() => null)
    if (!r?.ok) return
    const j: Estado = await r.json(); setD(j)
    if (j.solicitud) setV({ numero: j.solicitud.numero, nombre_negocio: j.solicitud.nombre_negocio, notas: j.solicitud.notas })
  }, [])
  useEffect(() => { void cargar() }, [cargar])
  if (!d || d.plataforma) return null

  async function enviar() {
    setTrabajando(true); setError(null)
    try {
      const r = await fetch('/api/suscripcion/whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) }, body: JSON.stringify(v) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error || 'No se pudo completar.'); return }
      await cargar()
    } finally { setTrabajando(false) }
  }

  const campo = 'w-full rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm'
  const sol = d.solicitud
  return (
    <section id="whatsapp" className="mt-6 rounded-2xl border border-border bg-surface p-5">
      <h2 className="flex items-center gap-2 font-semibold text-text"><MessageCircle size={16} className="text-accent" />iAgente de WhatsApp</h2>
      <p className="mt-1 text-sm text-text-muted">Contesta, califica y da seguimiento a tus leads por WhatsApp las 24 horas, e incluye una bandeja de conversaciones para que tu equipo tome el chat cuando quiera. Viene incluido en tu plan; lo instalamos nosotros en 2 a 3 días con tu número. Conectar tu propia Meta tú mismo llegará más adelante.</p>
      {!d.puede && <p className="mt-3 rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm text-text-muted">{d.motivo}</p>}
      {sol && <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 size={15} />{ESTADO[sol.estado] || sol.estado} · {sol.numero}</p>}
      {d.puede && isAdmin && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block font-medium text-text">Tu WhatsApp (con código de país)</span><input className={campo} value={v.numero} onChange={(e) => setV({ ...v, numero: e.target.value })} placeholder="593985663057" inputMode="numeric" /></label>
          <label className="text-sm"><span className="mb-1 block font-medium text-text">Nombre de tu negocio</span><input className={campo} value={v.nombre_negocio} onChange={(e) => setV({ ...v, nombre_negocio: e.target.value })} /></label>
          <label className="sm:col-span-2 text-sm"><span className="mb-1 block font-medium text-text">Algo que debamos saber (horarios, a quién derivar, tono)</span><textarea className={campo} rows={2} value={v.notas} onChange={(e) => setV({ ...v, notas: e.target.value })} /></label>
          <div className="sm:col-span-2"><button disabled={trabajando} onClick={enviar} className="btn btn-primario">{trabajando && <Loader2 size={14} className="animate-spin" />}{sol ? 'Actualizar mis datos' : 'Pedir mi instalación'}</button></div>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </section>
  )
}
