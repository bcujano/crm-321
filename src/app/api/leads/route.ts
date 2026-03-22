import { NextRequest, NextResponse } from 'next/server'
import { mockLeads } from '@/lib/mock-data'

// GET /api/leads - Lista leads con filtros
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const stage = searchParams.get('stage')
  const temperature = searchParams.get('temperature')
  const source = searchParams.get('source')
  const search = searchParams.get('search')

  let leads = [...mockLeads]

  if (stage && stage !== 'all') {
    leads = leads.filter((l) => l.stage === stage)
  }
  if (temperature && temperature !== 'all') {
    leads = leads.filter((l) => l.temperature === temperature)
  }
  if (source && source !== 'all') {
    leads = leads.filter((l) => l.source === source)
  }
  if (search) {
    const s = search.toLowerCase()
    leads = leads.filter(
      (l) =>
        l.nombre.toLowerCase().includes(s) ||
        l.telefono?.includes(s) ||
        l.servicio_detalle?.toLowerCase().includes(s)
    )
  }

  return NextResponse.json({ success: true, leads, total: leads.length })
}

// POST /api/leads - Crear nuevo lead
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // TODO: Insertar en Supabase cuando esté configurado
    const newLead = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      stage: 'nuevo',
      temperature: 'tibio',
      seguimientos_enviados: 0,
      agente_asignado: 'Byron',
      ...body,
    }

    return NextResponse.json({ success: true, lead: newLead }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}
