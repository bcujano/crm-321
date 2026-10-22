'use client'

// Plantillas de WhatsApp de ventas (321 INMO). Leídas de Meta: estado, categoría y texto; se pueden crear (van a revisión de Meta) y borrar desde aquí. Mismo sistema que las de Academy.
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Clock, Loader2, Plus, Trash2, XCircle } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { getAuthHeaders } from '@/lib/auth-context'
import { EMPRESA } from '@/lib/empresa'

export interface PlantillaMeta { nombre: string; estado: string; categoria: string; idioma: string; texto: string; variables: number; cabecera: string | null; textoCabecera: string | null; botones: string[]; calidad: string | null; motivo: string | null }
export interface RespuestaPlantillas { conectado: boolean; waba: string | null; plantillas: PlantillaMeta[]; uso: Record<string, string[]>; copy?: Record<string, { principio: string; objetivo: string; etapa: string; dia: number }>; error?: string; editable: boolean }

export const ESTADO: Record<string, [string, string]> = { APPROVED: ['Aprobada', 'bg-emerald-50 text-emerald-700'], PENDING: ['En revisión de Meta', 'bg-amber-50 text-amber-700'], REJECTED: ['Rechazada', 'bg-red-50 text-red-700'], PAUSED: ['Pausada', 'bg-gray-100 text-gray-600'], DISABLED: ['Desactivada', 'bg-gray-100 text-gray-600'] }
const CATEGORIA: Record<string, string> = { MARKETING: 'Marketing', UTILITY: 'Utilidad', AUTHENTICATION: 'Autenticación' }

export function usePlantillas() {
  const [d, setD] = useState<RespuestaPlantillas | null>(null)
  const recargar = useCallback(async () => {
    try { const r = await fetch('/api/follow-ups/plantillas', { headers: await getAuthHeaders() }); setD(await r.json()) } catch { setD({ conectado: false, waba: null, plantillas: [], uso: {}, editable: false, error: 'No se pudo cargar' }) }
  }, [])
  useEffect(() => { recargar() }, [recargar])
  return d ? Object.assign({}, d, { recargar }) : null
}

const campo = 'w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm'

function NuevaPlantilla({ listo }: { listo: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const [f, setF] = useState({ nombre: '', categoria: 'MARKETING', encabezado: '', cuerpo: '', b1: '', b2: '', b3: '', e1: '', e2: '' })
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const [cargando, setCargando] = useState(false)
  if (!abierto) return <div><button className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white" onClick={() => setAbierto(true)}><Plus size={13} />Crear plantilla nueva</button></div>
  const vars = [...new Set([...f.cuerpo.matchAll(/\{\{(\d+)\}\}/g)].map((m) => m[1]))]
  const enviar = async () => {
    setCargando(true); setMsg('')
    try {
      const r = await fetch('/api/follow-ups/plantillas', { method: 'POST', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: f.nombre, categoria: f.categoria, encabezado: f.encabezado, cuerpo: f.cuerpo, botones: [f.b1, f.b2, f.b3].filter(Boolean), ejemplo: [f.e1, f.e2] }) })
      const j = await r.json(); if (!r.ok) throw new Error(j.error)
      setOk(true); setMsg(`Enviada a Meta (${j.estado}). Aparece abajo con su estado.`); listo()
    } catch (e) { setOk(false); setMsg((e as Error).message) }
    setCargando(false)
  }
  return (
    <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
      <h3 className="text-sm font-semibold">Plantilla nueva (se envía a revisión de Meta)</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-text-muted">Nombre (se le agrega crm321_ al inicio)<input className={campo} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="reactiva_proyecto_pendiente" /></label>
        <label className="grid gap-1 text-xs text-text-muted">Categoría<select className={campo} value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}><option value="MARKETING">Marketing (ofrecer, persuadir)</option><option value="UTILITY">Utilidad (avisar algo que la persona espera)</option></select></label>
      </div>
      <label className="grid gap-1 text-xs text-text-muted">Encabezado (opcional, máx. 60)<input className={campo} value={f.encabezado} onChange={(e) => setF({ ...f, encabezado: e.target.value })} /></label>
      <label className="grid gap-1 text-xs text-text-muted">Mensaje. Usa {'{{1}}'} para el nombre y {'{{2}}'} para lo demás; no puede empezar ni terminar con una variable<textarea className={campo} rows={6} value={f.cuerpo} onChange={(e) => setF({ ...f, cuerpo: e.target.value })} placeholder="Hola {{1}}, ..." /></label>
      {vars.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{vars.slice(0, 2).map((v, i) => <label key={v} className="grid gap-1 text-xs text-text-muted">Ejemplo para {`{{${v}}}`} (Meta lo pide)<input className={campo} value={i === 0 ? f.e1 : f.e2} onChange={(e) => setF({ ...f, [i === 0 ? 'e1' : 'e2']: e.target.value })} /></label>)}</div>}
      <div className="grid gap-2 sm:grid-cols-3">{(['b1', 'b2', 'b3'] as const).map((k, i) => <label key={k} className="grid gap-1 text-xs text-text-muted">Botón de respuesta {i + 1} (opcional, máx. 25)<input className={campo} maxLength={25} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}</div>
      {msg && <p className={`text-sm ${ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg}</p>}
      <div className="flex gap-2">
        <button className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50" disabled={cargando || !f.nombre || !f.cuerpo} onClick={enviar}>{cargando ? <Loader2 size={13} className="animate-spin" /> : null}Enviar a revisión</button>
        <button className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium" onClick={() => setAbierto(false)}>Cerrar</button>
      </div>
    </div>
  )
}

export default function PlantillasWhatsApp() {
  const d = usePlantillas()
  if (!d) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-text-muted" /></div>
  const aprobadas = d.plantillas.filter((p) => p.estado === 'APPROVED').length
  const borrar = async (nombre: string) => {
    if (!confirm(`¿Borrar «${nombre}» de Meta? No se puede deshacer.`)) return
    const r = await fetch(`/api/follow-ups/plantillas?nombre=${encodeURIComponent(nombre)}`, { method: 'DELETE', headers: await getAuthHeaders() })
    const j = await r.json(); if (!r.ok) alert(j.error); else d.recargar()
  }
  return (
    <div className="grid gap-4 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold inline-flex items-center gap-2">Plantillas de WhatsApp de ventas <Ayuda termino="plantilla_whatsapp" /></h2>
        <p className="text-xs text-text-muted mt-1">Cuando el lead no escribió en las últimas 24 horas, WhatsApp solo deja enviarle una plantilla aprobada por Meta. Aquí ves cuáles tiene la cuenta de ventas, su estado y en qué paso de qué secuencia se usan. Se leen directamente de Meta.</p>
        {!d.conectado ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{d.error || 'No se pudo consultar a Meta.'}</p> : <p className="mt-3 text-xs text-text-muted"><b className="text-text">{aprobadas}</b> de {d.plantillas.length} aprobadas.</p>}
      </div>
      {d.editable && d.conectado && <NuevaPlantilla listo={() => d.recargar()} />}
      {d.plantillas.map((p) => {
        const [txt, cls] = ESTADO[p.estado] || [p.estado, 'bg-gray-100 text-gray-600']
        const usos = d.uso[p.nombre] || []
        const c = d.copy?.[p.nombre]
        return (
          <div key={p.nombre} className="bg-white rounded-xl border border-border p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0"><p className="font-medium text-sm break-all">{p.nombre}</p><p className="text-[11px] text-text-muted">{CATEGORIA[p.categoria] || p.categoria} · {p.idioma} · {p.variables} variable{p.variables === 1 ? '' : 's'}{p.cabecera && p.cabecera !== 'TEXT' ? ` · encabezado de ${p.cabecera === 'IMAGE' ? 'imagen' : p.cabecera === 'VIDEO' ? 'video' : 'documento'}` : ''}</p></div>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>{p.estado === 'APPROVED' ? <CheckCircle2 size={12} /> : p.estado === 'PENDING' ? <Clock size={12} /> : <XCircle size={12} />} {txt}</span>
                {d.editable && p.nombre.startsWith('crm321_') && !usos.length && <button title="Borrar de Meta" className="text-text-muted hover:text-red-600" onClick={() => borrar(p.nombre)}><Trash2 size={14} /></button>}
              </div>
            </div>
            {p.textoCabecera && <p className="mt-3 text-xs font-semibold">{p.textoCabecera}</p>}
            <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-alt/70 p-3 text-xs leading-relaxed">{p.texto}</p>
            {c && <p className="mt-2 rounded-lg bg-accent/5 p-2 text-[11px] text-text-muted"><b className="text-text">Para qué sirve:</b> {c.objetivo} <b className="text-text">Por qué funciona:</b> {c.principio}</p>}
            <p className="mt-2 text-[11px] text-text-muted">{usos.length ? `Usada en: ${usos.join(' · ')}` : 'Todavía no está asignada a ningún paso (se asigna al editar una secuencia).'}{p.motivo ? ` · Motivo de rechazo: ${p.motivo}` : ''}</p>
          </div>
        )
      })}
      <div className="rounded-xl border border-dashed border-border p-4 text-xs text-text-muted">
        Meta responde en minutos u horas y aquí aparece el estado. Si una plantilla necesita imagen o video en el encabezado, se crea en WhatsApp Manager (cuenta «{EMPRESA.nombre}») → Plantillas de mensajes.
      </div>
    </div>
  )
}
