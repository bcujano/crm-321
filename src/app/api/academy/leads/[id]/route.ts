import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { cursosVisibles, sinAcceso, verifyAcademyAuth, type UsuarioAcademy } from '@/lib/academy/auth'
import { normalizarTelefono, registrar } from '@/lib/academy/servidor'
import { cancelarPendientes } from '@/lib/academy/seguimientos'
import { confirmarPago } from '@/lib/academy/pagos'
import { enviarAcademy } from '@/lib/academy/seguimientos'
import { ETAPAS, type Curso } from '@/lib/academy/tipos'
import { enviarPlantilla, getPlantillas, plantillasActivas, rellenar } from '@/lib/academy/plantillas'
import { completar, fechaLarga, horaCorta, precioVigenteDe, proximaFecha } from '@/lib/academy/servidor'
import { dinero, totalTarjeta } from '@/lib/academy/precios'

type Ctx = { params: Promise<{ id: string }> }

async function puedeVer(u: UsuarioAcademy, lead: { agent_id: string | null; curso_id: string | null }) {
  if (u.esAdmin) return true
  if (u.rol === 'asesor') return lead.agent_id === u.id
  const ids = await cursosVisibles(u)
  return ids !== 'todos' && !!lead.curso_id && ids.includes(lead.curso_id)
}

export async function GET(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (u.rol === 'facilitador' && !u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('*, academy_cursos(titulo,slug)').eq('id', id).single()
  if (!lead) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (!(await puedeVer(u, lead))) return sinAcceso(403)
  const [{ data: actividades }, { data: diagnosticos }, { data: inscripciones }, { data: seguimientos }] = await Promise.all([
    db.from('academy_actividades').select('*').eq('lead_id', id).order('created_at', { ascending: false }).limit(200),
    db.from('academy_diagnosticos').select('*').eq('lead_id', id).order('created_at', { ascending: false }).limit(1),
    db.from('academy_inscripciones').select('*, academy_cursos(titulo,slug), academy_precios(nombre)').eq('lead_id', id),
    db.from('academy_seguimientos').select('*').eq('lead_id', id).order('programado_at').limit(50),
  ])
  return NextResponse.json({ lead, actividades, diagnostico: diagnosticos?.[0] || null, inscripciones, seguimientos })
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (u.rol === 'facilitador' && !u.esAdmin) return sinAcceso(403)
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('*').eq('id', id).single()
  if (!lead) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (!(await puedeVer(u, lead))) return sinAcceso(403)

  const cambios: Record<string, unknown> = { updated_at: new Date().toISOString() }
  for (const k of ['nombre', 'email', 'empresa', 'notas', 'temperatura', 'motivo_perdida']) if (b[k] !== undefined) cambios[k] = b[k]
  if (b.telefono !== undefined) {
    const tel = normalizarTelefono(String(b.telefono))
    if (tel.length < 9) return NextResponse.json({ error: 'Teléfono inválido' }, { status: 400 })
    cambios.telefono = tel
  }
  if (b.agent_id !== undefined) {
    if (!u.esAdmin) return NextResponse.json({ error: 'Solo un administrador reasigna' }, { status: 403 })
    cambios.agent_id = b.agent_id || null
  }
  if (b.etapa !== undefined && b.etapa !== lead.etapa) {
    if (!ETAPAS.some((e) => e.id === b.etapa)) return NextResponse.json({ error: 'Etapa inválida' }, { status: 400 })
    cambios.etapa = b.etapa
    await registrar(id, 'etapa', `${u.nombre} movió de «${lead.etapa}» a «${b.etapa}»`)
    if (b.etapa === 'perdido') await cancelarPendientes(id, null, ['bienvenida', 'recordatorio_pago', 'empuje_cierre', 'post_curso'])
  }
  const { error } = await db.from('academy_leads').update(cambios).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

/** Acciones sobre la persona: nota, mensaje manual por WhatsApp, marcar pagada, asistencia. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  const { id } = await params
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('*').eq('id', id).single()
  if (!lead) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (!(await puedeVer(u, lead))) return sinAcceso(403)

  // El facilitador solo puede marcar asistencia de sus cursos.
  if (u.rol === 'facilitador' && !u.esAdmin && b.accion !== 'asistencia') return sinAcceso(403)

  switch (b.accion) {
    case 'nota':
      await registrar(id, 'nota', `${u.nombre}: ${String(b.texto || '').slice(0, 1500)}`)
      return NextResponse.json({ ok: true })
    case 'mensaje': {
      const texto = String(b.texto || '').trim().slice(0, 1500)
      if (!texto) return NextResponse.json({ error: 'Escribe el mensaje' }, { status: 400 })
      // WhatsApp primero: solo se escribe dentro de las 24 h que abre la persona al escribirnos (sin plantillas pagadas, salvo que estén activadas).
      const r = await enviarAcademy(lead.telefono, texto)
      if (!r.ok && r.sinVentana) return NextResponse.json({ error: 'Esta persona no nos ha escrito en las últimas 24 horas. Podrás responderle cuando escriba por WhatsApp.' }, { status: 409 })
      if (!r.ok) return NextResponse.json({ error: r.error || 'No se pudo enviar' }, { status: 502 })
      await registrar(id, 'mensaje_out', texto, { por: u.nombre })
      await db.from('academy_leads').update({ ultimo_contacto: new Date().toISOString(), etapa: lead.etapa === 'inscrito' ? 'contactado' : lead.etapa }).eq('id', id)
      return NextResponse.json({ ok: true })
    }
    case 'plantilla': {
      // Fase de seguimiento: plantilla aprobada por Meta para quien no escribió en 24 h. Apagada por defecto (WhatsApp primero, costo cero).
      if (!plantillasActivas()) return NextResponse.json({ error: 'La fase de plantillas está apagada: a quien no nos ha escrito no se le envía nada.' }, { status: 409 })
      const p = (await getPlantillas()).find((x) => x.nombre === b.nombre)
      if (!p) return NextResponse.json({ error: 'Esa plantilla no existe en Configuración' }, { status: 400 })
      const valores = await valoresPlantilla(db, lead)
      const r = await enviarPlantilla(lead.telefono, p, valores)
      if (!r.ok) return NextResponse.json({ error: r.error || 'Meta no aceptó la plantilla' }, { status: 502 })
      await registrar(id, 'mensaje_out', rellenar(p.texto, valores), { por: u.nombre, plantilla: p.nombre })
      await db.from('academy_leads').update({ ultimo_contacto: new Date().toISOString() }).eq('id', id)
      return NextResponse.json({ ok: true })
    }
    case 'pagada': {
      const { data: insc } = await db.from('academy_inscripciones').select('id').eq('lead_id', id).eq('curso_id', b.curso_id || lead.curso_id).single()
      if (!insc) return NextResponse.json({ error: 'No tiene inscripción en ese curso' }, { status: 404 })
      await confirmarPago(insc.id, { forma: 'manual', monto: b.monto ? Number(b.monto) : undefined, por: u.nombre })
      return NextResponse.json({ ok: true })
    }
    case 'asistencia': {
      const asistio = b.asistio !== false
      const { data: insc } = await db.from('academy_inscripciones').select('id,estado').eq('lead_id', id).eq('curso_id', b.curso_id || lead.curso_id).single()
      if (!insc) return NextResponse.json({ error: 'Sin inscripción' }, { status: 404 })
      if (!['pagada', 'asistio', 'no_asistio'].includes(insc.estado)) return NextResponse.json({ error: 'Solo se marca asistencia a quien pagó' }, { status: 409 })
      await db.from('academy_inscripciones').update({ asistencia: asistio, estado: asistio ? 'asistio' : 'no_asistio' }).eq('id', insc.id)
      if (asistio && ['pagado', 'contactado', 'inscrito'].includes(lead.etapa)) await db.from('academy_leads').update({ etapa: 'asistio', updated_at: new Date().toISOString() }).eq('id', id)
      await registrar(id, 'sistema', `${u.nombre} marcó ${asistio ? 'asistencia' : 'inasistencia'}`)
      return NextResponse.json({ ok: true })
    }
    default:
      return NextResponse.json({ error: 'Acción inválida' }, { status: 400 })
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const u = await verifyAcademyAuth(request)
  if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const { id } = await params
  await getServiceClient().from('academy_leads').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}

/** Valores de las variables de una plantilla para esta persona: todo sale de la base (curso, fecha, precio publicado). */
async function valoresPlantilla(db: ReturnType<typeof getServiceClient>, lead: { nombre: string; curso_id: string | null; id: string }): Promise<Record<string, string>> {
  const v: Record<string, string> = { nombre: (lead.nombre || '').split(' ')[0] }
  if (!lead.curso_id) return v
  const { data: c } = await db.from('academy_cursos').select('*').eq('id', lead.curso_id).single()
  if (!c) return v
  const cc = await completar(c as Curso)
  const f = proximaFecha(cc.fechas)
  const { data: insc } = await db.from('academy_inscripciones').select('monto,estado').eq('lead_id', lead.id).eq('curso_id', lead.curso_id).maybeSingle()
  const vig = precioVigenteDe(cc).vigente
  const precio = insc?.monto != null && ['pagada', 'asistio'].includes(insc.estado) ? Number(insc.monto) : vig ? totalTarjeta(Number(vig.precio), Number(c.recargo_tarjeta_pct) || 0) : null
  return { ...v, curso: c.titulo, marca: '', fecha: f ? fechaLarga(f.inicio) : '', hora: f ? horaCorta(f.inicio) : '', lugar: f?.lugar || c.lugar || '', precio: precio != null ? dinero(precio) : '' }
}
