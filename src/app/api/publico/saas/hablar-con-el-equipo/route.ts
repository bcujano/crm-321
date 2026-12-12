import { NextRequest, NextResponse } from 'next/server'
import { upsertLeadByPhone, createActivity } from '@/lib/leads-service'
import { getServiceClient } from '@/lib/supabase'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { clasificarInteresEmpresas, type RespuestasEmpresas } from '@/lib/suscripciones/empresas-formulario'

// Formulario de calificación del plan Empresas («Hablar con el equipo»). Público: alimenta el CRM de la plataforma como un lead más, con su temperatura.
const VENTANA_MS = 10 * 60 * 1000
const MAX_POR_VENTANA = 5
const intentos = new Map<string, number[]>()
const texto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

async function agentePorDefecto(): Promise<string | null> {
  const { data } = await getServiceClient().from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
  return data?.[0]?.id ?? null
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida'
  const ahora = Date.now()
  const recientes = (intentos.get(ip) || []).filter((t) => ahora - t < VENTANA_MS)
  if (recientes.length >= MAX_POR_VENTANA) return NextResponse.json({ error: 'Demasiadas solicitudes. Intenta en unos minutos.' }, { status: 429 })
  intentos.set(ip, [...recientes, ahora])

  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true }) // trampa para bots
  const nombre = texto(b.nombre, 120)
  const telefono = texto(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return NextResponse.json({ error: 'Escribe tu nombre y un teléfono válido.' }, { status: 400 })

  const r: RespuestasEmpresas = {
    empresa: texto(b.empresa, 120), cargo: texto(b.cargo, 80), equipo: texto(b.equipo, 40), leads_mes: texto(b.leads_mes, 40),
    quiere: Array.isArray(b.quiere) ? b.quiere.map((x: unknown) => texto(x, 60)).filter(Boolean).slice(0, 12) : [],
    cuando: texto(b.cuando, 40), inversion: texto(b.inversion, 40),
  }
  const { temperatura, resumen } = clasificarInteresEmpresas(r)
  const origen = texto(b.origen, 300)
  try {
    const { lead } = await upsertLeadByPhone({
      nombre, telefono, email: texto(b.email, 120) || null, empresa_id: EMPRESA_321,
      source: 'sitio_web', service_type: 'crm_ia', servicio_detalle: 'Plan Empresas (sistema propio)',
      stage: 'nuevo', temperature: temperatura, agent_id: (await agentePorDefecto()) ?? undefined,
      // Notas = resumen «Campo: valor» (regla G).
      notas: `[Formulario Empresas] ${resumen}${origen ? `\nOrigen: ${origen}` : ''}`,
    })
    await createActivity({ lead_id: lead.id, type: 'nota', description: `Calificación del plan Empresas: ${resumen}` })
    return NextResponse.json({ ok: true, temperatura })
  } catch (e) {
    console.error('hablar-con-el-equipo:', e)
    return NextResponse.json({ error: 'No pudimos guardar tus datos. Escríbenos por WhatsApp.' }, { status: 500 })
  }
}
