'use client'

// Viralidad en la ficha de una referencia (Byron, 2026-11-19: «en referencias»): un botón pide el análisis a la PC y queda guardado
// (estudio_estado «viral:ref:<id>»); al volver a abrir la ficha se ve el último. Misma función y misma vista que la herramienta.
import { useEffect, useState } from 'react'
import { Flame, Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { toast } from '@/lib/toast'
import type { Analisis, MedicionVideo } from '@/lib/marketing/viralidad'
import { AnalisisViral } from './AnalisisViral'

interface Visto { pedido: { estado: string; error?: string; cuenta_ig: string; resultado?: MedicionVideo }; analisis: Analisis | null }

export function ViralidadReferencia({ id }: { id: string }) {
  const clave = `viral:ref:${id}`
  const [v, setV] = useState<Visto | null>(null)
  const [cuentas, setCuentas] = useState<{ cuenta_ig: string; marca: string }[]>([])
  const [cuenta, setCuenta] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const leer = () => accionContenidoIA<Visto>('viralidad_ver', { clave }).then((d) => { setV(d); setCuenta((c) => c || d.pedido.cuenta_ig) }).catch(() => setV(null))
  useEffect(() => { leer(); accionContenidoIA<{ cuentas: { cuenta_ig: string; marca: string }[] }>('clipping_opciones').then((d) => setCuentas(d.cuentas)).catch(() => undefined) }, [id])   // eslint-disable-line react-hooks/exhaustive-deps
  const enCurso = v && ['por_analizar', 'analizando'].includes(v.pedido.estado)
  useEffect(() => { if (!enCurso) return; const t = setInterval(leer, 10000); return () => clearInterval(t) }, [enCurso])   // eslint-disable-line react-hooks/exhaustive-deps
  async function pedir() {
    setOcupado(true)
    try { const r = await accionContenidoIA<{ aviso: string }>('viralidad_pedir', { biblioteca_id: id, cuenta_ig: cuenta }); toast.success(r.aviso); leer() } catch (e) { toast.error((e as Error).message) }
    setOcupado(false)
  }
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="mb-1.5 text-xs font-semibold">Viralidad de esta referencia en tu cuenta <Ayuda termino="modelo_viral" /></p>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <select className="rounded-md border border-border px-2 py-1" value={cuenta} onChange={(e) => setCuenta(e.target.value)}>
          <option value="">¿En qué cuenta la publicarías?</option>{cuentas.map((c) => <option key={c.cuenta_ig} value={c.cuenta_ig}>{c.marca}</option>)}
        </select>
        <button type="button" onClick={pedir} disabled={ocupado || !cuenta || !!enCurso} className="inline-flex items-center gap-1 rounded-md border border-accent px-2.5 py-1 text-accent disabled:opacity-50">
          {ocupado || enCurso ? <Loader2 size={12} className="animate-spin" /> : <Flame size={12} />} {v?.pedido.estado === 'listo' ? 'Volver a analizar' : 'Analizar viralidad'}</button>
      </div>
      {enCurso && <p className="text-[11px] text-text-muted">Tu PC está bajando, transcribiendo y midiendo el video (1 a 3 minutos).</p>}
      {v?.pedido.estado === 'error' && <p className="text-[11px] text-red-700">No se pudo: {v.pedido.error}</p>}
      {v?.analisis && <AnalisisViral a={v.analisis} medicion={v.pedido.resultado} />}
    </div>
  )
}
