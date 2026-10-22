import { NextRequest, NextResponse } from 'next/server'
import { getLeadById, updateLead, getActivities, createActivity, deleteLead, autoActivateSequence, shouldActivateSequence } from '@/lib/leads-service'
import { verifyAuth } from '@/lib/auth-helpers'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { id } = await params
    const [lead, activities] = await Promise.all([
      getLeadById(id),
      getActivities(id),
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
    if (esDeOtraEmpresa(auth, await getLeadById(id))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    // Non-admin: verify ownership before allowing update
    if (!auth.isAdmin) {
      const existing = await getLeadById(id)
      if (existing.agent_id !== auth.agent.id) {
        return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
      }
    }
    const body = await request.json()
    // Only admins can reassign leads to other agents
    if (body.agent_id && !auth.isAdmin) {
      body.agent_id = auth.agent.id
    }

    // Check if stage is changing (for auto-sequence activation)
    const oldLead = await getLeadById(id)
    const oldStage = oldLead.stage

    const lead = await updateLead(id, body)

    // Auto-activate follow-up sequence on stage change
    if (body.stage && shouldActivateSequence(oldStage, body.stage)) {
      await autoActivateSequence(id, body.stage)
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
    if (esDeOtraEmpresa(auth, await getLeadById(id))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    await deleteLead(id)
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
    if (esDeOtraEmpresa(auth, await getLeadById(id))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    // Non-admin: verify ownership before allowing activity creation
    if (!auth.isAdmin) {
      const lead = await getLeadById(id)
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
    })
    return NextResponse.json({ success: true, activity }, { status: 201 })
  } catch (error) {
    console.error('Error creating activity:', error)
    return NextResponse.json({ error: 'Error creating activity' }, { status: 400 })
  }
}
