'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Loader2, Send, FileText, CheckCircle2, MessageCircle } from 'lucide-react'
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { acaFetch, fechaHora } from '@/lib/academy/cliente'
import { ETAPAS, type LeadAcademy } from '@/lib/academy/tipos'
import { NOMBRE_MADUREZ, type ResultadoDiagnostico } from '@/lib/academy/diagnostico'
import { dinero } from '@/lib/academy/precios'
import { getAuthHeaders, useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

interface Ficha {
  lead: LeadAcademy & { academy_cursos?: { titulo: string } | null }
  actividades: { id: string; type: string; description: string; created_at: string }[]
  diagnostico: { resultado: ResultadoDiagnostico; respuestas: Record<string, string> } | null
  inscripciones: { id: string; curso_id: string; estado: string; monto: number | null; certificado_codigo: string | null; forma_pago: string | null; academy_cursos: { titulo: string }; academy_precios: { nombre: string } | null }[]
  seguimientos: { id: string; tipo: string; mensaje: string; programado_at: string; estado: string }[]
}
const ICONO: Record<string, string> = { mensaje_in: '💬', mensaje_out: '📤', nota: '📝', pago: '💳', etapa: '🔀', sistema: '⚙️', llamada: '📞' }
const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white'

export default function FichaPersona() {
  const { id } = useParams<{ id: string }>()
  const { agent } = useAuth()
  const [f, setF] = useState<Ficha | null>(null)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const [modo, setModo] = useState<'mensaje' | 'nota'>('mensaje')
  const [enviando, setEnviando] = useState(false)
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'

  const cargar = useCallback(() => acaFetch<Ficha>(`/api/academy/leads/${id}`).then(setF).catch((e) => setError(e.message)), [id])
  useEffect(() => { cargar() }, [cargar])

  const accion = async (cuerpo: Record<string, unknown>, ok: string) => {
    setEnviando(true)
    try { await acaFetch(`/api/academy/leads/${id}`, { body: cuerpo }); toast.success(ok); setTexto(''); await cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setEnviando(false) }
  }
  const patch = async (c: Record<string, unknown>) => { try { await acaFetch(`/api/academy/leads/${id}`, { method: 'PATCH', body: c }); await cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const certificado = async (inscId: string) => {
    const r = await fetch(`/api/academy/certificado/${inscId}`, { headers: await getAuthHeaders() })
    if (!r.ok) { toast.error((await r.json().catch(() => ({}))).error || 'No se pudo generar'); return }
    window.open(URL.createObjectURL(await r.blob()), '_blank')
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!f) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const { lead, diagnostico: d } = f
  const preguntaNombre = (k: string) => k.replace(/_/g, ' ')

  return (
    <div>
      <PageHeader eyebrow={<Link href="/academy/leads" className="hover:text-accent">← Personas</Link>} title={lead.nombre}
        subtitle={<>{lead.telefono} {lead.email ? `· ${lead.email}` : ''} · {lead.academy_cursos?.titulo || 'Sin curso'}{lead.lista_espera ? ' · en lista de espera' : ''}</>}
        actions={<a href={`https://wa.me/${lead.telefono.replace(/\D/g, '')}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[#25D366] text-white"><MessageCircle size={15} /> Abrir en WhatsApp</a>} />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-5">
          <div className="bg-white rounded-xl border border-border p-5">
            <div className="flex gap-2 mb-3">{(['mensaje', 'nota'] as const).map((m) => <button key={m} onClick={() => setModo(m)} className={`px-3 py-1.5 rounded-lg text-sm ${modo === m ? 'bg-accent/10 text-accent font-medium' : 'text-text-muted'}`}>{m === 'mensaje' ? 'Enviar WhatsApp' : 'Nota interna'}</button>)}</div>
            <textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} className={entrada} placeholder={modo === 'mensaje' ? 'Escribe el mensaje que recibirá por WhatsApp…' : 'Algo que el equipo deba saber…'} />
            <button disabled={!texto.trim() || enviando} onClick={() => accion(modo === 'mensaje' ? { accion: 'mensaje', texto } : { accion: 'nota', texto }, modo === 'mensaje' ? 'Mensaje enviado' : 'Nota guardada')} className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-40"><Send size={14} />{modo === 'mensaje' ? 'Enviar' : 'Guardar nota'}</button>
          </div>

          <div className="bg-white rounded-xl border border-border p-5">
            <h2 className="font-semibold mb-4">Actividad</h2>
            <div className="grid gap-3">
              {f.actividades.map((a) => (
                <div key={a.id} className="flex gap-3 text-sm"><span>{ICONO[a.type] || '•'}</span><div className="min-w-0 flex-1"><p className={`whitespace-pre-wrap break-words ${a.type === 'mensaje_in' ? 'font-medium' : ''}`}>{a.description}</p><p className="text-xs text-text-muted">{fechaHora(a.created_at)}</p></div></div>
              ))}
              {!f.actividades.length && <p className="text-sm text-text-muted">Sin actividad todavía.</p>}
            </div>
          </div>
        </div>

        <div className="grid gap-5 content-start">
          <div className="bg-white rounded-xl border border-border p-5 grid gap-3">
            <h2 className="font-semibold">Estado</h2>
            <label className="text-xs text-text-muted">Etapa <Ayuda termino="pipeline_academy" /><select value={lead.etapa} onChange={(e) => patch({ etapa: e.target.value })} className={`${entrada} mt-1`}>{ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></label>
            <label className="text-xs text-text-muted">Temperatura<select value={lead.temperatura} onChange={(e) => patch({ temperatura: e.target.value })} className={`${entrada} mt-1`}><option value="caliente">Caliente</option><option value="tibio">Tibio</option><option value="frio">Frío</option></select></label>
            {lead.etapa === 'perdido' && <label className="text-xs text-text-muted">Motivo<input defaultValue={lead.motivo_perdida || ''} onBlur={(e) => patch({ motivo_perdida: e.target.value })} className={`${entrada} mt-1`} /></label>}
            <p className="text-xs text-text-muted">Origen: {lead.fuente || 'sin dato'}{lead.utm?.utm_campaign ? ` · campaña ${lead.utm.utm_campaign}` : ''}</p>
          </div>

          {f.inscripciones.map((i) => (
            <div key={i.id} className="bg-white rounded-xl border border-border p-5 grid gap-2">
              <h2 className="font-semibold">{i.academy_cursos.titulo}</h2>
              <p className="text-sm text-text-muted">Inscripción: <b className="text-text">{i.estado.replace('_', ' ')}</b>{i.monto != null ? ` · ${dinero(Number(i.monto))}` : ''}{i.academy_precios ? ` (${i.academy_precios.nombre})` : ''}{i.forma_pago ? ` · ${i.forma_pago}` : ''}</p>
              <div className="flex gap-2 flex-wrap mt-1">
                {['pendiente', 'lista_espera'].includes(i.estado) && <button disabled={enviando} onClick={() => { if (confirm('¿Marcar este pago como recibido? Se le confirmará a la persona por WhatsApp.')) accion({ accion: 'pagada', curso_id: i.curso_id }, 'Pago registrado') }} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm">Marcar pagada</button>}
                {['pagada', 'no_asistio'].includes(i.estado) && <button disabled={enviando} onClick={() => accion({ accion: 'asistencia', curso_id: i.curso_id, asistio: true }, 'Asistencia marcada')} className="px-3 py-1.5 border border-border rounded-lg text-sm">Marcar asistió</button>}
                {i.estado === 'pagada' && <button disabled={enviando} onClick={() => accion({ accion: 'asistencia', curso_id: i.curso_id, asistio: false }, 'Inasistencia marcada')} className="px-3 py-1.5 text-sm text-text-muted">No asistió</button>}
                {i.estado === 'asistio' && <button onClick={() => certificado(i.id)} className="px-3 py-1.5 border border-border rounded-lg text-sm inline-flex items-center gap-1.5"><FileText size={14} /> Certificado <Ayuda termino="certificado" /></button>}
              </div>
            </div>
          ))}

          {d && (
            <div className="bg-white rounded-xl border border-border p-5">
              <h2 className="font-semibold mb-3">Diagnóstico <Ayuda termino="diagnostico_academy" /></h2>
              <div className="text-sm grid gap-1.5 mb-3">
                <p>Uso de IA: <b>{d.resultado.madurez}/100</b> · {NOMBRE_MADUREZ[d.resultado.madurez_nivel]} <Ayuda termino="madurez_ia" /></p>
                <p>Encaje con consultoría: <b>{d.resultado.ajuste_consultoria}/100</b> <Ayuda termino="encaje_consultoria" /></p>
                <p>Lo que más le frena: <b>{d.resultado.brecha.titulo}</b></p>
              </div>
              <div className="border-t border-border pt-3 grid gap-1.5 text-sm">{Object.entries(d.respuestas).map(([k, v]) => <p key={k}><span className="text-text-muted capitalize">{preguntaNombre(k)}:</span> {v}</p>)}</div>
            </div>
          )}

          {f.seguimientos.length > 0 && (
            <div className="bg-white rounded-xl border border-border p-5">
              <h2 className="font-semibold mb-3">Mensajes programados</h2>
              <div className="grid gap-2 text-xs">{f.seguimientos.map((s) => <div key={s.id} className="flex gap-2 items-start"><CheckCircle2 size={13} className={s.estado === 'enviado' ? 'text-emerald-600' : s.estado === 'pendiente' ? 'text-amber-500' : 'text-text-muted'} /><div><b>{s.tipo.replace('_', ' ')}</b> · {s.estado} · {fechaHora(s.programado_at)}</div></div>)}</div>
            </div>
          )}
          {admin && <button onClick={() => { if (confirm('¿Borrar a esta persona y todo su historial?')) acaFetch(`/api/academy/leads/${id}`, { method: 'DELETE' }).then(() => { window.location.href = '/academy/leads' }) }} className="text-xs text-red-600 text-left">Borrar persona</button>}
        </div>
      </div>
    </div>
  )
}
