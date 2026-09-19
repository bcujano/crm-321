'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckSquare, ChevronDown, Loader2, Phone, PhoneCall, Square } from 'lucide-react'
import { crearNotificacion, fetchReuniones, marcarTareaReunion } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi } from '@/components/ui'

const ESTADO: Record<string, { label: string; chip: string }> = {
  llamando: { label: 'Llamando', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  realizada: { label: 'Realizada', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  no_contesto: { label: 'No contestó', chip: 'bg-amber-50 text-amber-800 border-amber-300' },
  whatsapp_enviado: { label: 'Enviado por WhatsApp', chip: 'bg-violet-50 text-violet-700 border-violet-200' },
  error: { label: 'Error', chip: 'bg-red-50 text-red-700 border-red-200' },
  pendiente: { label: 'Pendiente', chip: 'bg-slate-50 text-slate-600 border-slate-200' },
}
const fecha = (f: string) => new Date(f).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function RegistroReunionesPage() {
  const { isAdmin, agent } = useAuth()
  const [lista, setLista] = useState<any[]>([])
  const [sel, setSel] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [probando, setProbando] = useState(false)

  const cargar = useCallback(async () => {
    try { setLista((await fetchReuniones()).reuniones || []) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => {
    if (!lista.some((r) => r.estado === 'llamando')) return
    const t = setInterval(cargar, 15000)
    return () => clearInterval(t)
  }, [lista, cargar])

  async function abrir(id: string) {
    try { setSel((await fetchReuniones(id)).reunion) } catch (e: any) { toast.error(e.message) }
  }
  async function alternar(i: number) {
    const hecha = !sel.tareas[i].hecha
    setSel({ ...sel, tareas: sel.tareas.map((t: any, j: number) => (j === i ? { ...t, hecha } : t)) })
    await marcarTareaReunion(sel.id, i, hecha).catch((e) => toast.error(e.message))
    cargar()
  }
  async function probarLlamada() {
    if (!confirm('El Gerente General IA te llamará ahora a tu celular para probar el sistema. ¿Continuar?')) return
    setProbando(true)
    try {
      await crearNotificacion({ nivel: 'critica', departamento: 'general', titulo: 'Prueba del sistema de llamadas de dirección',
        detalle: 'Es una llamada de prueba. Confirma que me escuchas bien y dime una decisión de ejemplo, por ejemplo: "asigna los leads calientes a Byron".',
        opciones: 'Pide una decisión de ejemplo y confírmala.' })
      toast.success('Llamando… contesta tu celular')
      setTimeout(cargar, 3000)
    } catch (e: any) { toast.error(e.message) }
    setProbando(false)
  }

  if (!isAdmin) return <div className="bg-white rounded-xl border border-border p-10 text-center text-sm text-text-muted">Solo administradores.</div>

  const delMes = lista.filter((r) => r.created_at >= new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString())
  const tareasPend = lista.reduce((t, r) => t + (r.tareas || []).filter((x: any) => !x.hecha).length, 0)
  const decisiones = delMes.reduce((t, r) => t + (r.decisiones || []).length, 0)

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="eyebrow mb-2 flex items-center gap-1.5"><PhoneCall size={13} className="text-accent" /> Inteligencia</p>
          <h1 className="font-display text-3xl sm:text-[2.1rem] leading-tight">Registro de reuniones</h1>
          <p className="text-sm text-text-muted mt-1.5">Cada llamada de tus gerentes IA: lo que se habló, lo que decidiste y lo que queda por hacer.</p>
        </div>
        {agent?.role === 'superadmin' && (
          <button onClick={probarLlamada} disabled={probando}
            className="flex items-center gap-2 rounded-full bg-primary text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {probando ? <Loader2 size={15} className="animate-spin" /> : <Phone size={15} />} Probar llamada ahora
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Kpi label="Reuniones este mes" value={delMes.length} />
        <Kpi label="Decisiones tomadas" value={decisiones} hint="este mes" />
        <Kpi label="Tareas pendientes" value={tareasPend} tone={tareasPend ? 'text-accent' : ''} />
      </div>

      <div className="grid lg:grid-cols-[380px_1fr] gap-4">
        <div className="bg-white rounded-xl border border-border divide-y divide-border max-h-[640px] overflow-y-auto">
          {cargando && <div className="flex justify-center py-10"><Loader2 className="animate-spin text-text-muted" /></div>}
          {!cargando && lista.length === 0 && <p className="p-8 text-center text-sm text-text-muted">Aún no hay reuniones. Cuando un gerente IA te llame, quedará aquí.</p>}
          {lista.map((r) => {
            const e = ESTADO[r.estado] || ESTADO.pendiente
            return (
              <button key={r.id} onClick={() => abrir(r.id)} className={`w-full text-left px-4 py-3 transition ${sel?.id === r.id ? 'bg-surface-alt' : 'hover:bg-surface-alt/60'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] border rounded-full px-2 py-0.5 ${e.chip}`}>{e.label}</span>
                  <span className="text-[11px] text-text-muted">{fecha(r.created_at)}</span>
                </div>
                <p className="text-sm font-medium mt-1.5 line-clamp-2">{r.asunto}</p>
                <p className="text-xs text-text-muted mt-0.5">{r.cargo}{r.duracion_seg ? ` · ${Math.floor(r.duracion_seg / 60)}:${String(r.duracion_seg % 60).padStart(2, '0')} min` : ''}</p>
              </button>
            )
          })}
        </div>

        <div className="bg-white rounded-xl border border-border p-6 min-h-[320px]">
          {!sel ? (
            <p className="text-sm text-text-muted text-center py-16">Elige una reunión para ver el detalle.</p>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="eyebrow">{sel.cargo} · {fecha(sel.created_at)}</p>
                <h2 className="text-xl font-semibold mt-1">{sel.asunto}</h2>
                {sel.detalle && <p className="text-sm text-text-muted mt-1 whitespace-pre-line">{sel.detalle}</p>}
              </div>
              {sel.resumen && (
                <div><p className="eyebrow mb-1.5">Resumen</p><p className="text-sm leading-relaxed">{sel.resumen}</p></div>
              )}
              {!!sel.decisiones?.length && (
                <div><p className="eyebrow mb-1.5">Decisiones</p>
                  <ul className="space-y-1.5">{sel.decisiones.map((d: any, i: number) => <li key={i} className="text-sm flex gap-2"><span className="text-accent">●</span>{d.decision}</li>)}</ul>
                </div>
              )}
              {!!sel.tareas?.length && (
                <div><p className="eyebrow mb-1.5">Tareas</p>
                  <div className="space-y-1">
                    {sel.tareas.map((t: any, i: number) => (
                      <button key={i} onClick={() => alternar(i)} className="w-full flex items-start gap-2 text-left text-sm rounded-lg px-2 py-1.5 hover:bg-surface-alt">
                        {t.hecha ? <CheckSquare size={16} className="text-emerald-600 shrink-0 mt-0.5" /> : <Square size={16} className="text-text-muted shrink-0 mt-0.5" />}
                        <span className={t.hecha ? 'line-through text-text-muted' : ''}>{t.tarea}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {sel.grabacion_url && (
                <div><p className="eyebrow mb-1.5">Grabación</p><audio controls src={sel.grabacion_url} className="w-full" /></div>
              )}
              {sel.transcripcion && (
                <details className="group">
                  <summary className="eyebrow cursor-pointer flex items-center gap-1">Transcripción <ChevronDown size={12} className="group-open:rotate-180 transition" /></summary>
                  <p className="text-sm whitespace-pre-line mt-2 text-text-muted leading-relaxed">{sel.transcripcion}</p>
                </details>
              )}
              {sel.error_mensaje && <p className="text-xs text-red-600">{sel.error_mensaje}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
