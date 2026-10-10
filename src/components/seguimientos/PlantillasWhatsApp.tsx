'use client'

// Plantillas de WhatsApp de ventas (321 INMO). Leídas de Meta: estado, categoría y texto. Mismo sistema que las de Academy.
import { useEffect, useState } from 'react'
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { getAuthHeaders } from '@/lib/auth-context'

export interface PlantillaMeta { nombre: string; estado: string; categoria: string; idioma: string; texto: string; variables: number; cabecera: string | null; textoCabecera: string | null; botones: string[]; calidad: string | null; motivo: string | null }
export interface RespuestaPlantillas { conectado: boolean; waba: string | null; plantillas: PlantillaMeta[]; uso: Record<string, string[]>; error?: string; editable: boolean }

export const ESTADO: Record<string, [string, string]> = { APPROVED: ['Aprobada', 'bg-emerald-50 text-emerald-700'], PENDING: ['En revisión de Meta', 'bg-amber-50 text-amber-700'], REJECTED: ['Rechazada', 'bg-red-50 text-red-700'], PAUSED: ['Pausada', 'bg-gray-100 text-gray-600'], DISABLED: ['Desactivada', 'bg-gray-100 text-gray-600'] }
const CATEGORIA: Record<string, string> = { MARKETING: 'Marketing', UTILITY: 'Utilidad', AUTHENTICATION: 'Autenticación' }

export function usePlantillas() {
  const [d, setD] = useState<RespuestaPlantillas | null>(null)
  useEffect(() => { (async () => { try { const r = await fetch('/api/follow-ups/plantillas', { headers: await getAuthHeaders() }); setD(await r.json()) } catch { setD({ conectado: false, waba: null, plantillas: [], uso: {}, editable: false, error: 'No se pudo cargar' }) } })() }, [])
  return d
}

export default function PlantillasWhatsApp() {
  const d = usePlantillas()
  if (!d) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-text-muted" /></div>
  const aprobadas = d.plantillas.filter((p) => p.estado === 'APPROVED').length
  return (
    <div className="grid gap-4 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold inline-flex items-center gap-2">Plantillas de WhatsApp de ventas <Ayuda termino="plantilla_whatsapp" /></h2>
        <p className="text-xs text-text-muted mt-1">Cuando el lead no escribió en las últimas 24 horas, WhatsApp solo deja enviarle una plantilla aprobada por Meta. Aquí ves cuáles tiene la cuenta de ventas, su estado y en qué paso de qué secuencia se usan. Se leen directamente de Meta.</p>
        {!d.conectado ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{d.error || 'No se pudo consultar a Meta.'}</p> : <p className="mt-3 text-xs text-text-muted"><b className="text-text">{aprobadas}</b> de {d.plantillas.length} aprobadas.</p>}
      </div>
      {d.plantillas.map((p) => {
        const [txt, cls] = ESTADO[p.estado] || [p.estado, 'bg-gray-100 text-gray-600']
        const usos = d.uso[p.nombre] || []
        return (
          <div key={p.nombre} className="bg-white rounded-xl border border-border p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0"><p className="font-medium text-sm break-all">{p.nombre}</p><p className="text-[11px] text-text-muted">{CATEGORIA[p.categoria] || p.categoria} · {p.idioma} · {p.variables} variable{p.variables === 1 ? '' : 's'}{p.cabecera && p.cabecera !== 'TEXT' ? ` · encabezado de ${p.cabecera === 'IMAGE' ? 'imagen' : p.cabecera === 'VIDEO' ? 'video' : 'documento'}` : ''}</p></div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>{p.estado === 'APPROVED' ? <CheckCircle2 size={12} /> : p.estado === 'PENDING' ? <Clock size={12} /> : <XCircle size={12} />} {txt}</span>
            </div>
            {p.textoCabecera && <p className="mt-3 text-xs font-semibold">{p.textoCabecera}</p>}
            <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-alt/70 p-3 text-xs leading-relaxed">{p.texto}</p>
            <p className="mt-2 text-[11px] text-text-muted">{usos.length ? `Usada en: ${usos.join(' · ')}` : 'Todavía no está asignada a ningún paso (se asigna al editar una secuencia).'}{p.motivo ? ` · Motivo de rechazo: ${p.motivo}` : ''}</p>
          </div>
        )
      })}
      <div className="rounded-xl border border-dashed border-border p-4 text-xs text-text-muted">
        <b className="text-text">¿Una plantilla nueva?</b> Se crea en WhatsApp Manager (cuenta «321 Soluciones Inmobiliarias») → Plantillas de mensajes → Crear plantilla, categoría Marketing o Utilidad, idioma Español. Para que lleve imagen o video, elige «Imagen» o «Video» en Encabezado y sube un ejemplo. Meta responde en minutos u horas y aquí aparece su estado.
      </div>
    </div>
  )
}
