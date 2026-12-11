'use client'

// Recordatorio dentro del sistema (Byron, 2026-12-10: «un recordatorio en el sistema que le lleve al pago»): aparece arriba, en cualquier
// pantalla, mientras la cuenta está «por pagar» o falta una semana o menos para el vencimiento de un cobro con enlace.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'

export function AvisoPago() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<{ texto: string; enlace: string | null; monto: number | null } | null>(null)
  const { agent } = useAuth()
  useEffect(() => {
    if (!agent || agent.role === 'superadmin') return
    let vivo = true
    ;(async () => {
      const r = await fetch('/api/suscripcion', { headers: await getAuthHeaders() }).catch(() => null)
      if (!r?.ok) return
      const j = await r.json()
      // Solo se avisa si hay un cobro esperando (una semana antes del vencimiento) o la cuenta ya está por pagar.
      if (vivo && j.suscripcion && (j.pendiente || j.cuenta === 'por_pagar')) setD({ texto: j.texto, enlace: j.pendiente?.enlace || null, monto: j.pendiente?.monto ?? null })
    })()
    return () => { vivo = false }
  }, [agent])
  if (!d) return null
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
      <AlertTriangle size={18} className="shrink-0" />
      <span className="min-w-0 flex-1">{d.texto}</span>
      {isAdmin && (d.enlace
        ? <a href={d.enlace} className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white">Pagar{d.monto ? ` $${Number(d.monto).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : ''}</a>
        : <Link href="/suscripcion" className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white">Ir a pagar</Link>)}
    </div>
  )
}
