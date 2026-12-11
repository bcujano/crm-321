import { NextRequest, NextResponse } from 'next/server'
import { getLeads, createLead, deleteLeadsInBulk, deleteAllLeads } from '@/lib/leads-service'
import { errorPorCupoDeLeads } from '@/lib/suscripciones/servidor'
import { verifyAuth } from '@/lib/auth-helpers'
import { empresaDe } from '@/lib/empresa-sesion'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const leads = await getLeads({
      stage: searchParams.get('stage') || undefined,
      temperature: searchParams.get('temperature') || undefined,
      source: searchParams.get('source') || undefined,
      search: searchParams.get('search') || undefined,
      // Los agentes que no son admin solo ven sus leads: el filtro va en la consulta, no después en memoria.
      agentId: auth.isAdmin ? undefined : auth.agent.id,
      empresaId: empresaDe(auth),
    })
    const filtered = leads
    return NextResponse.json({ success: true, leads: filtered, total: filtered.length })
  } catch (error) {
    console.error('Error fetching leads:', error)
    return NextResponse.json({ error: 'Error fetching leads' }, { status: 500 })
  }
}

// Bulk DELETE: { ids: string[] } or { all: true }
export async function DELETE(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  if (!auth.isAdmin) return NextResponse.json({ error: 'Solo admins pueden eliminar leads en masa' }, { status: 403 })

  try {
    const body = await request.json()
    if (body.all === true) {
      // Borrar TODA la base de leads es irreversible: solo el superadmin.
      if (auth.agent.role !== 'superadmin') {
        return NextResponse.json({ error: 'Solo el superadmin puede eliminar todos los leads' }, { status: 403 })
      }
      await deleteAllLeads(empresaDe(auth))
      return NextResponse.json({ success: true, message: 'Todos los leads eliminados' })
    }
    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return NextResponse.json({ error: 'Debes enviar ids o all: true' }, { status: 400 })
    }
    await deleteLeadsInBulk(body.ids, empresaDe(auth))
    return NextResponse.json({ success: true, deleted: body.ids.length })
  } catch (error) {
    console.error('Error bulk deleting leads:', error)
    return NextResponse.json({ error: 'Error al eliminar leads' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await request.json()
    // Auto-assign to creating agent if not specified
    if (!body.agent_id && !auth.isAdmin) {
      body.agent_id = auth.agent.id
    }
    // La empresa sale de la sesión, nunca de lo que mande el navegador.
    delete body.empresa_id
    const empresaId = empresaDe(auth)
    const tope = empresaId ? await errorPorCupoDeLeads(empresaId) : null
    if (tope) return NextResponse.json({ error: tope }, { status: 402 })
    const lead = await createLead(empresaId ? { ...body, empresa_id: empresaId } : body)
    return NextResponse.json({ success: true, lead }, { status: 201 })
  } catch (error) {
    console.error('Error creating lead:', error)
    return NextResponse.json({ error: 'Error creating lead' }, { status: 400 })
  }
}
