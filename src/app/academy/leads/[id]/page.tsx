'use client'

// Ficha de una persona de Academy. Mismo esqueleto que la de 321 INMO (cabecera con contacto editable, avance por etapas, acciones
// rápidas, notas, actividad) más lo propio de Academy: diagnóstico, filtro de perfil, inscripciones y pagos, mensajes programados.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Calendar, Check, CheckCircle2, FileText, Loader2, Mail, MessageCircle, Pencil, Phone, PhoneCall, Send, Trash2, X } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch, fechaCorta, fechaHora } from '@/lib/academy/cliente'
import { ETAPAS, origenLead, type LeadAcademy } from '@/lib/academy/tipos'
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
interface Usuario { id: string; nombre: string; academy_rol: string | null }

const ICONO: Record<string, string> = { mensaje_in: '💬', mensaje_out: '📤', nota: '📝', pago: '💳', etapa: '🔀', sistema: '⚙️', llamada: '📞' }
const ENCAJE = { caliente: ['Encaje alto', 'bg-rose-100 text-rose-700'], tibio: ['Encaje medio', 'bg-amber-100 text-amber-700'], frio: ['Encaje bajo', 'bg-sky-100 text-sky-700'] } as const
const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20'
const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?'
const tarjeta = 'bg-white rounded-2xl border border-border p-6'

function Titulo({ children }: { children: React.ReactNode }) { return <h2 className="mb-4 text-base font-semibold">{children}</h2> }

export default function FichaPersona() {
  const { id } = useParams<{ id: string }>()
  const { agent } = useAuth()
  const [f, setF] = useState<Ficha | null>(null)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const [modo, setModo] = useState<'mensaje' | 'nota'>('mensaje')
  const [enviando, setEnviando] = useState(false)
  const [edit, setEdit] = useState<null | { nombre: string; telefono: string; email: string; empresa: string }>(null)
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [llamada, setLlamada] = useState<{ id: string; estado: string; ms: number | null } | null>(null)
  const [cita, setCita] = useState<null | { fecha: string; hora: string; motivo: string }>(null)
  const [plant, setPlant] = useState<null | { lista: { nombre: string; titulo: string; texto: string }[]; activas: boolean; estados: Record<string, string> | null }>(null)
  const sondeo = useRef<ReturnType<typeof setInterval> | null>(null)
  const admin = agent?.role === 'superadmin' || agent?.academy_rol === 'admin'

  const cargar = useCallback(() => acaFetch<Ficha>(`/api/academy/leads/${id}`).then(setF).catch((e) => setError(e.message)), [id])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => { acaFetch<{ plantillas: { nombre: string; titulo: string; texto: string }[]; plantillas_meta: { activas: boolean; estados: Record<string, string> | null } }>('/api/academy/config').then((r) => setPlant({ lista: r.plantillas, activas: r.plantillas_meta.activas, estados: r.plantillas_meta.estados })).catch(() => undefined) }, [])
  useEffect(() => { if (admin) acaFetch<{ usuarios: Usuario[] }>('/api/academy/usuarios').then((r) => setUsuarios(r.usuarios.filter((u) => u.academy_rol === 'asesor' || u.academy_rol === 'admin'))).catch(() => undefined) }, [admin])
  useEffect(() => () => { if (sondeo.current) clearInterval(sondeo.current) }, [])

  const accion = async (cuerpo: Record<string, unknown>, ok: string) => {
    setEnviando(true)
    try { await acaFetch(`/api/academy/leads/${id}`, { body: cuerpo }); toast.success(ok); setTexto(''); await cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } finally { setEnviando(false) }
  }
  const patch = async (c: Record<string, unknown>, ok?: string) => { try { await acaFetch(`/api/academy/leads/${id}`, { method: 'PATCH', body: c }); if (ok) toast.success(ok); await cargar() } catch (e) { toast.error(e instanceof Error ? e.message : 'Error') } }
  const certificado = async (inscId: string) => {
    const r = await fetch(`/api/academy/certificado/${inscId}`, { headers: await getAuthHeaders() })
    if (!r.ok) { toast.error((await r.json().catch(() => ({}))).error || 'No se pudo generar'); return }
    window.open(URL.createObjectURL(await r.blob()), '_blank')
  }
  const borrar = () => { if (confirm('¿Borrar a esta persona con todo su historial, diagnóstico e inscripciones? No se puede deshacer.')) acaFetch(`/api/academy/leads/${id}`, { method: 'DELETE' }).then(() => { window.location.href = '/academy/leads' }).catch((e) => toast.error(e.message)) }

  const llamarConIA = async () => {
    try {
      const r = await acaFetch<{ call_id: string }>('/api/academy/llamar', { body: { lead_id: id } })
      setLlamada({ id: r.call_id, estado: 'registered', ms: null })
      sondeo.current = setInterval(async () => {
        try {
          const s = await acaFetch<{ status: string; duration_ms: number | null }>(`/api/academy/llamar?call_id=${r.call_id}`)
          setLlamada({ id: r.call_id, estado: s.status, ms: s.duration_ms })
          if (s.status === 'ended' || s.status === 'error') { if (sondeo.current) clearInterval(sondeo.current); cargar() }
        } catch { /* se reintenta */ }
      }, 4000)
    } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo llamar') }
  }

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!f) return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>
  const { lead, diagnostico: d } = f
  const etapaIdx = ETAPAS.findIndex((e) => e.id === lead.etapa)
  const encaje = ENCAJE[lead.temperatura]
  const notas = f.actividades.filter((a) => a.type === 'nota')
  const fueraDePerfil = d && d.resultado.apto === false
  const wa = `https://wa.me/${lead.telefono.replace(/\D/g, '')}`
  // WhatsApp primero: desde el CRM solo se responde dentro de las 24 h que abre la persona al escribir.
  const enVentana = !!lead.ultimo_inbound_at && Date.now() - new Date(lead.ultimo_inbound_at).getTime() < 24 * 3600 * 1000
  const calendario = cita && cita.fecha ? (() => {
    const ini = new Date(`${cita.fecha}T${cita.hora || '10:00'}:00-05:00`), fin = new Date(ini.getTime() + 30 * 60000)
    const z = (x: Date) => x.toISOString().replace(/[-:]|\.\d{3}/g, '')
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(cita.motivo || `Llamada con ${lead.nombre}`)}&dates=${z(ini)}/${z(fin)}&details=${encodeURIComponent(`${lead.nombre} · ${lead.telefono}\n${lead.academy_cursos?.titulo || ''}`)}`
  })() : null

  return (
    <div className="max-w-[1400px]">
      <Link href="/academy/leads" className="text-xs font-medium uppercase tracking-wider text-text-muted hover:text-accent">← Personas</Link>

      {/* Cabecera */}
      <section className={`${tarjeta} mt-3`}>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold text-white" style={{ background: ETAPAS[etapaIdx]?.color || '#6366f1' }}>{iniciales(lead.nombre)}</span>
            <div className="min-w-0">
              {edit ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className={entrada} value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} placeholder="Nombre" aria-label="Nombre" />
                  <input className={entrada} value={edit.empresa} onChange={(e) => setEdit({ ...edit, empresa: e.target.value })} placeholder="Negocio o empresa" aria-label="Empresa" />
                  <input className={entrada} value={edit.telefono} onChange={(e) => setEdit({ ...edit, telefono: e.target.value })} placeholder="WhatsApp" aria-label="Teléfono" />
                  <input className={entrada} value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} placeholder="Correo" aria-label="Correo" />
                  <div className="flex gap-2 sm:col-span-2">
                    <button onClick={async () => { await patch({ nombre: edit.nombre, empresa: edit.empresa || null, telefono: edit.telefono, email: edit.email || null }, 'Datos guardados'); setEdit(null) }} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white"><Check size={14} /> Guardar</button>
                    <button onClick={() => setEdit(null)} className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-text-muted"><X size={14} /> Cancelar</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-display text-3xl leading-tight">{lead.nombre}</h1>
                    <button onClick={() => setEdit({ nombre: lead.nombre, telefono: lead.telefono, email: lead.email || '', empresa: lead.empresa || '' })} className="rounded-lg p-1.5 text-text-muted hover:bg-surface-alt hover:text-accent" aria-label="Editar datos" title="Editar datos"><Pencil size={15} /></button>
                    {fueraDePerfil && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">Fuera de perfil</span>}
                    {lead.lista_espera && <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-700">En lista de espera</span>}
                  </div>
                  <p className="mt-1 text-sm text-text-muted">{lead.empresa ? `${lead.empresa} · ` : ''}{origenLead(lead) || 'Sin curso'}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-text-muted">
                    <a href={wa} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 hover:text-accent"><Phone size={14} /> {lead.telefono}</a>
                    {lead.email && <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 hover:text-accent"><Mail size={14} /> {lead.email}</a>}
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Encaje">
            {(['frio', 'tibio', 'caliente'] as const).map((tp) => (
              <button key={tp} onClick={() => patch({ temperatura: tp })} className={`rounded-full px-3 py-1 text-xs font-medium transition ${lead.temperatura === tp ? ENCAJE[tp][1] : 'bg-surface-alt text-text-muted hover:bg-border'}`}>{ENCAJE[tp][0]}</button>
            ))}
            <Ayuda termino="encaje_consultoria" lado="izquierda" />
          </div>
        </div>

        {/* Avance por etapas */}
        <ol className="mt-6 grid grid-cols-3 gap-2 border-t border-border pt-5 sm:grid-cols-6" aria-label="Etapa">
          {ETAPAS.filter((e) => e.id !== 'perdido' && e.id !== 'otro_nivel').map((e, i) => {
            const hecho = i < etapaIdx && lead.etapa !== 'perdido', actual = e.id === lead.etapa
            return (
              <li key={e.id}>
                <button onClick={() => patch({ etapa: e.id })} className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${actual ? 'border-transparent text-white shadow-sm' : hecho ? 'border-border bg-surface-alt text-text' : 'border-dashed border-border text-text-muted hover:border-accent/50'}`} style={actual ? { background: e.color } : undefined} title={e.ayuda}>
                  <span className="block text-[11px] opacity-80">Paso {i + 1}</span><span className="block truncate text-sm font-medium">{e.nombre}</span>
                </button>
              </li>
            )
          })}
        </ol>
        {lead.etapa === 'perdido' && (
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
            <p className="font-medium text-slate-800">Perdido</p>
            <label className="mt-2 block text-xs text-text-muted">Motivo<input defaultValue={lead.motivo_perdida || ''} onBlur={(e) => patch({ motivo_perdida: e.target.value })} className={`${entrada} mt-1`} /></label>
          </div>
        )}
        {lead.etapa !== 'perdido' && <button onClick={() => { if (confirm('¿Marcar a esta persona como perdida? Se cancelan sus mensajes programados.')) patch({ etapa: 'perdido' }) }} className="mt-3 text-xs text-text-muted hover:text-red-600">Marcar como perdida</button>}
      </section>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="grid gap-6">
          {/* Conversación */}
          <section className={tarjeta}>
            <div className="mb-3 flex gap-2">{(['mensaje', 'nota'] as const).map((m) => <button key={m} onClick={() => setModo(m)} className={`rounded-lg px-3 py-1.5 text-sm ${modo === m ? 'bg-accent/10 font-medium text-accent' : 'text-text-muted hover:bg-surface-alt'}`}>{m === 'mensaje' ? 'Enviar WhatsApp' : 'Nota interna'}</button>)}</div>
            <textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} className={entrada} placeholder={modo === 'mensaje' ? 'Escribe el mensaje que recibirá por WhatsApp…' : 'Algo que el equipo deba saber…'} />
            {modo === 'mensaje' && !enVentana && (
              <div className="mt-3 rounded-xl border border-border bg-surface-alt/60 p-3">
                <p className="text-xs text-text-muted">Esta persona no nos ha escrito en las últimas 24 horas: el mensaje libre no le llega. Puedes esperar a que escriba (no se paga nada) o usar una plantilla aprobada por Meta, que Meta cobra. <Ayuda termino="plantilla_whatsapp" /></p>
                {!plant?.activas && <p className="mt-1.5 text-xs font-medium text-amber-700">La fase de plantillas está apagada: se encenderá cuando las plantillas estén aprobadas.</p>}
                {plant && (
                  <div className="mt-3 grid gap-2">
                    {plant.lista.map((p) => {
                      const est = plant.estados?.[p.nombre] || (plant.estados ? 'NO_REGISTRADA' : null)
                      const aprobada = est === 'APPROVED'
                      const previa = p.texto.replace(/\{nombre\}/g, lead.nombre.split(' ')[0]).replace(/\{curso\}/g, lead.academy_cursos?.titulo || 'el curso')
                      return (
                        <div key={p.nombre} className="rounded-lg border border-border bg-white p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <b className="text-sm">{p.titulo || p.nombre}</b>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${aprobada ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{aprobada ? 'Aprobada' : est === 'PENDING' ? 'En revisión de Meta' : est === 'REJECTED' ? 'Rechazada' : est ? 'No registrada en Meta' : 'Estado desconocido'}</span>
                          </div>
                          <p className="mt-1 text-xs text-text-muted">{previa}</p>
                          <button disabled={!plant.activas || !aprobada || enviando} onClick={() => { if (confirm(`¿Enviar «${p.titulo || p.nombre}» a ${lead.nombre}? Meta cobra este mensaje.`)) accion({ accion: 'plantilla', nombre: p.nombre }, 'Plantilla enviada') }} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-40"><Send size={12} /> Enviar plantilla</button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
            <button disabled={!texto.trim() || enviando || (modo === 'mensaje' && !enVentana)} onClick={() => accion(modo === 'mensaje' ? { accion: 'mensaje', texto } : { accion: 'nota', texto }, modo === 'mensaje' ? 'Mensaje enviado' : 'Nota guardada')} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-40"><Send size={14} />{modo === 'mensaje' ? 'Enviar' : 'Guardar nota'}</button>
          </section>

          {/* Notas */}
          {(lead.notas || notas.length > 0) && (
            <section className={tarjeta}>
              <Titulo>Notas</Titulo>
              {lead.notas && <div className="mb-3 whitespace-pre-line rounded-xl bg-surface-alt p-4 text-sm text-text-muted">{lead.notas}</div>}
              <div className="grid gap-2.5">{notas.map((n) => <div key={n.id} className="rounded-xl border border-border p-3.5 text-sm"><p className="whitespace-pre-wrap break-words">{n.description}</p><p className="mt-1 text-xs text-text-muted">{fechaHora(n.created_at)}</p></div>)}</div>
            </section>
          )}

          {/* Actividad */}
          <section className={tarjeta}>
            <Titulo>Actividad</Titulo>
            <ol className="relative grid gap-4 border-l border-border pl-5">
              {f.actividades.map((a) => (
                <li key={a.id} className="relative text-sm">
                  <span className="absolute -left-[31px] flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs ring-1 ring-border">{ICONO[a.type] || '•'}</span>
                  <p className={`whitespace-pre-wrap break-words ${a.type === 'mensaje_in' ? 'font-medium' : ''}`}>{a.description}</p>
                  <p className="text-xs text-text-muted">{fechaHora(a.created_at)}</p>
                </li>
              ))}
              {!f.actividades.length && <p className="text-sm text-text-muted">Sin actividad todavía.</p>}
            </ol>
          </section>
        </div>

        <div className="grid gap-6">
          {/* Acciones rápidas */}
          <section className={tarjeta}>
            <Titulo>Acciones rápidas</Titulo>
            <div className="grid gap-2.5">
              <a href={wa} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100"><MessageCircle size={15} /> Abrir en WhatsApp</a>
              <a href={`tel:${lead.telefono}`} className="inline-flex items-center gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-700 hover:bg-sky-100"><Phone size={15} /> Llamar</a>
              <button onClick={llamarConIA} disabled={!!llamada && llamada.estado !== 'ended'} className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"><PhoneCall size={15} /> {llamada && llamada.estado !== 'ended' ? 'Llamada en curso' : 'Llamar con IA'}</button>
              {llamada && <p className="rounded-lg bg-surface-alt px-3 py-2 text-xs text-text-muted">{{ registered: 'Marcando…', ongoing: 'En llamada', ended: 'Llamada terminada', error: 'La llamada falló' }[llamada.estado] || llamada.estado}{llamada.ms ? ` · ${Math.round(llamada.ms / 1000)} s` : ''}</p>}
              <button onClick={() => setCita(cita ? null : { fecha: '', hora: '10:00', motivo: '' })} className="inline-flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100"><Calendar size={15} /> Agendar llamada o reunión</button>
              {cita && (
                <div className="grid gap-2 rounded-xl border border-border p-3.5">
                  <div className="grid grid-cols-2 gap-2"><input type="date" className={entrada} value={cita.fecha} onChange={(e) => setCita({ ...cita, fecha: e.target.value })} aria-label="Fecha" /><input type="time" className={entrada} value={cita.hora} onChange={(e) => setCita({ ...cita, hora: e.target.value })} aria-label="Hora" /></div>
                  <input className={entrada} placeholder={`Llamada con ${lead.nombre}`} value={cita.motivo} onChange={(e) => setCita({ ...cita, motivo: e.target.value })} aria-label="Motivo" />
                  {calendario ? <a href={calendario} target="_blank" rel="noopener" onClick={() => acaFetch(`/api/academy/leads/${id}`, { body: { accion: 'nota', texto: `Agendó ${cita.motivo || 'una llamada'} para el ${cita.fecha} a las ${cita.hora}` } }).then(cargar).catch(() => undefined)} className="rounded-lg bg-accent px-4 py-2 text-center text-sm font-medium text-white">Crear en Google Calendar</a> : <p className="text-xs text-text-muted">Elige la fecha para crear el evento.</p>}
                </div>
              )}
            </div>
          </section>

          {/* Asignación y datos */}
          <section className={tarjeta}>
            <Titulo>Detalles</Titulo>
            <dl className="grid gap-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-text-muted">Origen</dt><dd className="text-right">{lead.fuente || 'sin dato'}{lead.utm?.utm_campaign ? ` · ${lead.utm.utm_campaign}` : ''}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-text-muted">Se inscribió</dt><dd>{fechaCorta(lead.created_at)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-text-muted">Último contacto</dt><dd>{lead.ultimo_contacto ? fechaHora(lead.ultimo_contacto) : 'Ninguno'}</dd></div>
              {admin && (
                <label className="grid gap-1 text-text-muted">Asesor a cargo
                  <select value={lead.agent_id || ''} onChange={(e) => patch({ agent_id: e.target.value || null }, 'Asesor asignado')} className={entrada}><option value="">Sin asignar</option>{usuarios.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
                </label>
              )}
            </dl>
          </section>

          {/* Diagnóstico */}
          <section className={tarjeta}>
              <Titulo>Diagnóstico <Ayuda termino="diagnostico_academy" /></Titulo>
              {!d && <p className="text-sm text-text-muted">Todavía no completó el diagnóstico de la landing. Sin él no tiene habilitados el pago ni la inscripción.</p>}
              {d && <>
              {d.resultado.apto !== undefined && (
                <p className={`mb-4 rounded-xl px-4 py-2.5 text-sm font-medium ${d.resultado.apto ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>{d.resultado.apto ? 'Cumple el perfil del curso: pago e inscripción habilitados.' : 'Fuera de perfil: ya usa IA por encima del nivel del curso. No tiene el pago habilitado.'}</p>
              )}
              <div className="mb-4 grid gap-1.5 text-sm">
                <p>Uso de IA: <b>{d.resultado.madurez}/100</b> · {NOMBRE_MADUREZ[d.resultado.madurez_nivel]} <Ayuda termino="madurez_ia" /></p>
                <p>Encaje con consultoría: <b>{d.resultado.ajuste_consultoria}/100</b> <Ayuda termino="encaje_consultoria" /></p>
                <p>Lo que más le frena: <b>{d.resultado.brecha.titulo}</b></p>
              </div>
              <div className="grid gap-1.5 border-t border-border pt-4 text-sm">{Object.entries(d.respuestas).map(([k, v]) => <p key={k}><span className="capitalize text-text-muted">{k.replace(/_/g, ' ')}:</span> {v}</p>)}</div>
              </>}
            </section>

          {/* Inscripciones y pago */}
          {!f.inscripciones.length && (
            <section className={tarjeta}><Titulo>Inscripción y pago</Titulo><p className="text-sm text-text-muted">Todavía no tiene una inscripción a un curso.</p></section>
          )}
          {f.inscripciones.map((i) => (
            <section key={i.id} className={`${tarjeta} grid gap-2`}>
              <h2 className="text-base font-semibold">{i.academy_cursos.titulo}</h2>
              <p className="text-sm text-text-muted">Inscripción: <b className="text-text">{i.estado.replace('_', ' ')}</b>{i.monto != null ? ` · ${dinero(Number(i.monto))}` : ''}{i.academy_precios ? ` (${i.academy_precios.nombre})` : ''}{i.forma_pago ? ` · ${i.forma_pago}` : ''}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {['pendiente', 'lista_espera'].includes(i.estado) && <button disabled={enviando} onClick={() => { if (confirm('¿Marcar este pago como recibido? Se le confirmará a la persona por WhatsApp.')) accion({ accion: 'pagada', curso_id: i.curso_id }, 'Pago registrado') }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm text-white">Marcar pagada</button>}
                {['pagada', 'no_asistio'].includes(i.estado) && <button disabled={enviando} onClick={() => accion({ accion: 'asistencia', curso_id: i.curso_id, asistio: true }, 'Asistencia marcada')} className="rounded-lg border border-border px-3 py-1.5 text-sm">Marcar asistió</button>}
                {i.estado === 'pagada' && <button disabled={enviando} onClick={() => accion({ accion: 'asistencia', curso_id: i.curso_id, asistio: false }, 'Inasistencia marcada')} className="px-3 py-1.5 text-sm text-text-muted">No asistió</button>}
                {i.estado === 'asistio' && <button onClick={() => certificado(i.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm"><FileText size={14} /> Certificado <Ayuda termino="certificado" /></button>}
              </div>
            </section>
          ))}

          <section className={tarjeta}>
              <Titulo>Mensajes programados</Titulo>
              {!f.seguimientos.length && <p className="text-sm text-text-muted">No hay mensajes programados para esta persona.</p>}
              <div className="grid gap-2.5 text-xs">{f.seguimientos.map((s) => <div key={s.id} className="flex items-start gap-2"><CheckCircle2 size={14} className={s.estado === 'enviado' ? 'text-emerald-600' : s.estado === 'pendiente' ? 'text-amber-500' : 'text-text-muted'} /><div><b>{s.tipo.replace('_', ' ')}</b> · {s.estado} · {fechaHora(s.programado_at)}</div></div>)}</div>
            </section>

          {admin && <button onClick={borrar} className="inline-flex w-fit items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 size={14} /> Borrar persona</button>}
        </div>
      </div>
    </div>
  )
}
