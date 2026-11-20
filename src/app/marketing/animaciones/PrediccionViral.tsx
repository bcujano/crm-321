'use client'

// Análisis de viralidad de una pieza del CRM en su ficha, antes de aprobarla (lib/marketing/viralidad.ts). Con «Medir el video» la PC
// transcribe la pieza y suma sus criterios con cita (motor/viralidad.py).
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import type { Analisis } from '@/lib/marketing/viralidad'
import { AnalisisViral } from '../viralidad/AnalisisViral'

export function PrediccionViral({ id, cuenta }: { id: string; cuenta?: string }) {
  const [d, setD] = useState<{ analisis: Analisis; medicion: { estado: string; error?: string } | null } | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const cargar = () => accionContenidoIA('prediccion_viral', { id }).then(setD).catch((e) => setError((e as Error).message))
  useEffect(() => { setD(null); cargar() }, [id])   // eslint-disable-line react-hooks/exhaustive-deps
  async function medir() {
    setOcupado(true)
    try { const r = await accionContenidoIA<{ aviso: string }>('viralidad_pedir', { pieza_id: id, cuenta_ig: cuenta }); toast.success(r.aviso); cargar() } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }
  const m = d?.medicion
  return (
    <section className="rounded-xl border border-border bg-white p-4">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">Viralidad: qué se espera de esta pieza <Ayuda termino="modelo_viral" /></h3>
      {error && <p className="text-xs text-red-700">{error}</p>}
      {!d && !error && <p className="text-xs text-text-muted"><Loader2 size={12} className="mr-1 inline animate-spin" />Calculando…</p>}
      {d && <AnalisisViral a={d.analisis} />}
      {d && (!m || m.estado === 'error') && cuenta && (
        <button type="button" onClick={medir} disabled={ocupado} className="mt-3 rounded-lg border border-accent px-3 py-1.5 text-xs text-accent disabled:opacity-50">
          {ocupado ? 'Pidiendo…' : m?.estado === 'error' ? 'Volver a medir el video' : 'Medir el video (criterios con cita)'}</button>)}
      {m && ['por_analizar', 'analizando'].includes(m.estado) && <p className="mt-2 text-[11px] text-text-muted">Tu PC está midiendo el video; vuelve a abrir la ficha en unos minutos.</p>}
      {m?.estado === 'error' && <p className="mt-1 text-[11px] text-red-700">La medición falló: {m.error}</p>}
    </section>
  )
}
