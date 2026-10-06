'use client'

// Botón «Probar PayPhone» de Configuración: crea un link de $1 (no se cobra) para saber si PayPhone ya acepta links por API.
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { acaFetch } from '@/lib/academy/cliente'

export default function ProbarPayphone() {
  const [r, setR] = useState<null | { ok: boolean; url?: string; error?: string }>(null)
  const [cargando, setCargando] = useState(false)
  const probar = async () => {
    setCargando(true)
    try { setR(await acaFetch('/api/academy/payphone/probar', { body: {} })) } catch (e) { setR({ ok: false, error: e instanceof Error ? e.message : 'Error' }) } finally { setCargando(false) }
  }
  return (
    <div className="rounded-lg border border-border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>¿PayPhone ya crea links automáticos? La prueba crea un link de $1 que no se cobra.</span>
        <button onClick={probar} disabled={cargando} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50">{cargando && <Loader2 size={12} className="animate-spin" />} Probar PayPhone</button>
      </div>
      {r && (r.ok
        ? <p className="mt-2 text-emerald-700">Funciona: PayPhone creó el link. Desde ahora cada persona recibe su propio link con el monto exacto.</p>
        : <p className="mt-2 text-amber-700">Todavía no: {r.error}</p>)}
    </div>
  )
}
