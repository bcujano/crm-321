'use client'

// Tarjeta de «Cierre de hoy» en el inicio del CRM (Byron, 19-nov: «todo debe estar en el o los dashboards», sin campana).
// Lee lo mismo que la pestaña de Seguimientos: /api/cierre. Solo para administradores.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, PauseCircle, Target } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import type { FilaCierre } from '@/lib/cierre'

type Datos = { filas: FilaCierre[]; resumen: { leads: number; conValor: number; total: number }; pausa?: { pausada: boolean; leadsEsperando: number }; cobros?: { monto: number; vencida: boolean }[] }
const usd = (n: number) => '$' + Math.round(n).toLocaleString('es-EC')

export default function CierreTarjeta() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<Datos | null>(null)
  useEffect(() => {
    if (!isAdmin) return
    ;(async () => { try { const r = await fetch('/api/cierre', { headers: await getAuthHeaders() }); if (r.ok) setD(await r.json()) } catch { /* la tarjeta no aparece */ } })()
  }, [isAdmin])
  if (!isAdmin || !d) return null
  const top = d.filas.slice(0, 3)
  return (
    <div className="mb-6 rounded-xl border border-border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow inline-flex items-center gap-1.5"><Target size={13} /> Cierre de hoy <Ayuda termino="cierre_del_dia" /></p>
          <p className="mt-1 text-xl font-semibold">{d.resumen.leads} leads para mover{d.resumen.conValor ? <span className="text-base font-normal text-text-muted"> · {usd(d.resumen.total)} en {d.resumen.conValor} con valor</span> : null}</p>
        </div>
        <Link href="/follow-ups?vista=cierre" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90">Ver la lista <ArrowRight size={14} /></Link>
      </div>
      {d.pausa?.pausada && <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"><PauseCircle size={14} /> Seguimiento pausado: Meta sin pagar · {d.pausa.leadsEsperando} leads esperando</p>}
      {!!d.cobros?.length && <p className="mt-3 text-sm text-text-muted">Cobros por vencer en 7 días: <b className="text-text">{d.cobros.length}</b> · {usd(d.cobros.reduce((s, c) => s + c.monto, 0))}{d.cobros.some((c) => c.vencida) ? <span className="text-red-700"> · {d.cobros.filter((c) => c.vencida).length} vencida(s)</span> : null}</p>}
      {top.length > 0 && (
        <ul className="mt-3 grid gap-1.5 text-sm">
          {top.map((f) => <li key={f.leadId} className="flex justify-between gap-3"><Link href={`/leads/${f.leadId}`} className="font-medium hover:underline">{f.nombre}</Link><span className="text-text-muted text-right">{f.paso}</span></li>)}
        </ul>
      )}
    </div>
  )
}
