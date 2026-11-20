'use client'

// Predicción temprana, ANTES de crear la pieza (Byron, 2026-11-19: «antes de crear»): con lo que ya se sabe (cuenta, formato, estilo,
// duración y el gancho o tema que estás escribiendo) se calcula en el navegador con el mismo modelo y la misma función que todo lo demás
// (lib/marketing/viralidad.ts). No mide el video: eso viene después, en la ficha.
import { useEffect, useMemo, useState } from 'react'
import { accionContenidoIA } from '@/lib/api'
import type { ModeloViral } from '@/lib/marketing/modelo-viral'
import { analizar } from '@/lib/marketing/viralidad'
import { AnalisisViral } from './AnalisisViral'

let cache: Promise<ModeloViral | null> | null = null
const cargarModelo = () => (cache ||= accionContenidoIA<{ modelo: ModeloViral | null }>('modelo_viral').then((d) => d.modelo).catch(() => null))

export function PrediccionTemprana({ cuenta, tipo, estilo, segundos, texto, motor }: { cuenta: string; tipo: 'reel' | 'carrusel'; estilo?: string; segundos?: number; texto: string; motor?: string }) {
  const [m, setM] = useState<ModeloViral | null | undefined>(undefined)
  useEffect(() => { cargarModelo().then(setM) }, [])
  const a = useMemo(() => (m === undefined || !cuenta || texto.trim().length < 8 ? null
    : analizar(m, { cuenta, tipo, estilo: estilo || null, motor: motor || (tipo === 'carrusel' ? 'carrusel' : 'hyperframes'), fecha: new Date().toISOString(), segundos: segundos || null, texto })),
  [m, cuenta, tipo, estilo, segundos, texto, motor])
  if (!cuenta) return <p className="rounded-lg bg-surface-alt/60 p-2.5 text-[11px] text-text-muted">Elige la cuenta para ver qué se espera de esta pieza antes de crearla.</p>
  if (!a) return null
  return (
    <details className="rounded-lg border border-border bg-surface-alt/40 p-2.5">
      <summary className="cursor-pointer text-xs font-medium">Antes de crear: qué se espera y qué mejorar ({a.predicciones.filter((p) => p.usar).length ? 'con predicción' : 'sin predicción confiable'} · {a.sugerencias.length} sugerencias)</summary>
      <div className="mt-2"><AnalisisViral a={a} compacto /></div>
    </details>
  )
}
