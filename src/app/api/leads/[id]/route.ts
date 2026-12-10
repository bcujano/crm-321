import { NextRequest, NextResponse } from 'next/server'
import { getLeadById, updateLead, getActivities, createActivity, deleteLead, autoActivateSequence, shouldActivateSequence } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'
import { opcionesPorHistorial } from '@/lib/secuencia-historial'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'
import { clienteDe } from '@/lib/cliente-empresa'
import { guardarPlazo } from '@/lib/plazo-inicio-servidor'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    const [lead, activities] = await Promise.all([
      getLeadById(id, await clienteDe(auth)),
      getActivities(id, await clienteDe(auth)),
    ])
    // Non-admin can only see their own assigned leads
    if (esDeOtraEmpresa(auth, lead) || (!auth.isAdmin && lead.agent_id !== auth.agent.id)) {
      return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    }
    return NextResponse.json({ success: true, lead, activities })
  } catch (error) {
    console.error('Error fetching lead:', error)
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    if (esDeOtraEmpresa(auth, await getLeadById(id, await clienteDe(auth)))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    // Non-admin: verify ownership before allowing update
    if (!auth.isAdmin) {
      const existing = await getLeadById(id, await clienteDe(auth))
      if (existing.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }
    const body = await request.json()
    delete body.desde_tablero   // marca del tablero: mover una tarjeta SÍ cambia la secuencia, según el historial del lead
    // Only admins can reassign leads to other agents
    if (body.agent_id && !auth.isAdmin) {
      body.agent_id = auth.agent.id
    }

    // Check if stage is changing (for auto-sequence activation)
    const oldLead = await getLeadById(id, await clienteDe(auth))
    const oldStage = oldLead.stage

    // Plazo de inicio escrito a mano en la ficha: la fecha estimada sale de las mismas reglas que usa el agente (lib/plazo-inicio.ts).
    let plazoManual: string | null | undefined
    if ('plazo_inicio' in body) { plazoManual = typeof body.plazo_inicio === 'string' ? body.plazo_inicio.trim() : null; delete body.plazo_inicio }
    delete body.inicio_estimado
    delete body.plazo_inicio_at
    if (plazoManual !== undefined) {
      const db = await clienteDe(auth)
      if (plazoManual) await guardarPlazo(db, id, plazoManual)
      else await db.from('leads').update({ plazo_inicio: null, inicio_estimado: null, plazo_inicio_at: new Date().toISOString() }).eq('id', id)
    }

    const lead = Object.keys(body).length ? await updateLead(id, body, await clienteDe(auth)) : await getLeadById(id, await clienteDe(auth))

    // Auto-activate follow-up sequence on stage change
    if (body.stage && shouldActivateSequence(oldStage, body.stage)) {
      const { data: env } = await (await clienteDe(auth)).from('scheduled_follow_ups').select('sent_at').eq('lead_id', id).eq('status', 'sent').order('sent_at', { ascending: false }).limit(1)
      await autoActivateSequence(id, body.stage, opcionesPorHistorial({ ultimoEnvio: env?.[0]?.sent_at, ultimoContacto: oldLead.ultimo_contacto }))
    }

    return NextResponse.json({ success: true, lead })
  } catch (error) {
    console.error('Error updating lead:', error)
    return NextResponse.json({ error: 'Error updating lead' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo admins pueden eliminar leads' }, { status: 403 })

  try {
    const { id } = await params
    if (esDeOtraEmpresa(auth, await getLeadById(id, await clienteDe(auth)))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    await deleteLead(id, await clienteDe(auth))
    return NextResponse.json({ success: true, message: 'Lead eliminado' })
  } catch (error) {
    console.error('Error deleting lead:', error)
    return NextResponse.json({ error: 'Error deleting lead' }, { status: 400 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    if (esDeOtraEmpresa(auth, await getLeadById(id, await clienteDe(auth)))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    // Non-admin: verify ownership before allowing activity creation
    if (!auth.isAdmin) {
      const lead = await getLeadById(id, await clienteDe(auth))
      if (lead.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }
    const body = await request.json()
    const activity = await createActivity({
      lead_id: id,
      type: body.type,
      description: body.description,
      metadata: body.metadata,
    }, await clienteDe(auth))
    return NextResponse.json({ success: true, activity }, { status: 201 })
  } catch (error) {
    console.error('Error creating activity:', error)
    return NextResponse.json({ error: 'Error creating activity' }, { status: 400 })
  }
}
