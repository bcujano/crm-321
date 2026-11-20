'use client'

// Resumen de viralidad en las tarjetas de Reels, Carruseles, Clipping y Yapping antes de aprobar (lib/marketing/viralidad.ts → resumenTarjeta).
// Una sola consulta por lista.
import { useEffect, useState } from 'react'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'

const ANTES = ['por_aprobar', 'pendiente']

export function useResumenViral(piezas: { id: string; estado: string }[]) {
  const ids = piezas.filter((p) => ANTES.includes(p.estado)).map((p) => p.id).slice(0, 80).join(',')
  const [r, setR] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!ids) return
    accionContenidoIA<{ resumen: Record<string, string> }>('prediccion_viral_lote', { ids: ids.split(',') }).then((d) => setR(d.resumen)).catch(() => undefined)
  }, [ids])
  return r
}

export function ChipViral({ texto }: { texto?: string }) {
  if (!texto) return null
  return <span className="inline-flex w-fit items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] text-orange-800">Se espera: {texto} <Ayuda termino="modelo_viral" /></span>
}
