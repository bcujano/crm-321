import { NextRequest, NextResponse } from 'next/server'

// POST /api/webhook
// Recibe leads desde n8n (WhatsApp agent, prospectador, etc.)
// Headers requeridos: x-webhook-secret
export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-webhook-secret')
  if (secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { action, data } = body

    switch (action) {
      case 'new_lead': {
        // n8n envía nuevo lead desde WhatsApp
        // TODO: Conectar con Supabase cuando esté configurado
        console.log('New lead from n8n:', data)
        return NextResponse.json({
          success: true,
          message: 'Lead registrado',
          // lead_id: result.id // cuando conectemos Supabase
        })
      }

      case 'update_lead': {
        // n8n actualiza estado de un lead
        console.log('Update lead from n8n:', data)
        return NextResponse.json({ success: true, message: 'Lead actualizado' })
      }

      case 'log_activity': {
        // n8n registra una actividad (mensaje enviado, cotización, etc.)
        console.log('Log activity from n8n:', data)
        return NextResponse.json({ success: true, message: 'Actividad registrada' })
      }

      case 'follow_up_sent': {
        // n8n confirma que envió un seguimiento
        console.log('Follow-up sent from n8n:', data)
        return NextResponse.json({ success: true, message: 'Seguimiento registrado' })
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}

// GET /api/webhook
// n8n puede consultar leads pendientes de seguimiento
export async function GET(request: NextRequest) {
  const secret = request.headers.get('x-webhook-secret')
  if (secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  switch (type) {
    case 'pending_follow_ups': {
      // TODO: Query Supabase for leads with proximo_seguimiento <= now
      return NextResponse.json({
        success: true,
        follow_ups: [],
        message: 'Conectar con Supabase para datos reales',
      })
    }

    case 'hot_leads': {
      // TODO: Query Supabase for leads with temperature = 'caliente'
      return NextResponse.json({
        success: true,
        leads: [],
        message: 'Conectar con Supabase para datos reales',
      })
    }

    default:
      return NextResponse.json({ error: 'Specify type parameter' }, { status: 400 })
  }
}
