// Cobro de un acuerdo firmado en creator (docs/47 §4, punto 3): creator pide aquí el link del anticipo y los enlaces de las cuotas.
// Protegida con la clave COBROS_CLAVE_EXTERNA (variable de entorno en Vercel y en creator, nunca en el repo), en la cabecera
// `x-cobros-clave`. El cobro queda a nombre del lead (se busca o se crea por su WhatsApp) en la empresa 321, línea AiUDA.
// Nada se le envía al cliente desde aquí: creator muestra el link en la reunión y Byron decide cuándo mandar cada cuota.
//  POST { telefono, nombre, email?, concepto, acuerdo_ref, anticipo, cuotas: [{ monto, vence_el? }], forma? }
//  GET  ?acuerdo_ref=…  → estado de cada cobro del acuerdo (para que creator muestre qué está pagado), verificado con PayPhone.
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { acotar } from '@/lib/cliente-empresa'
import { upsertLeadByPhone } from '@/lib/leads-service'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { crearPlanAcuerdo, enlaceCobro, verificarCobro } from '@/lib/cobros/servidor'
import type { Cobro, FormaCobro } from '@/lib/cobros/reglas'

function autorizado(request: NextRequest) {
  const esperada = process.env.COBROS_CLAVE_EXTERNA || ''
  const dada = request.headers.get('x-cobros-clave') || ''
  if (esperada.length < 24 || dada.length !== esperada.length) return false
  return timingSafeEqual(Buffer.from(dada), Buffer.from(esperada))
}

const db321 = () => acotar(getServiceClient(), EMPRESA_321, new Set(['leads', 'cobros', 'lead_activities']))
const resumen = (c: Cobro) => ({ id: c.id, tipo: c.tipo, cuota: c.cuota_n, de: c.cuotas_total, monto: Number(c.monto), estado: c.estado, vence_el: c.vence_el, enlace: enlaceCobro(c), pagado_at: c.pagado_at })

export async function GET(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const ref = new URL(request.url).searchParams.get('acuerdo_ref') || ''
  if (!ref) return NextResponse.json({ error: 'Falta acuerdo_ref' }, { status: 400 })
  const db = db321()
  const { data } = await db.from('cobros').select('*').eq('acuerdo_ref', ref).order('cuota_n', { nullsFirst: true })
  // Antes de responder se le pregunta a PayPhone por cada cobro sin pagar que ya tuvo link: si lo pagaron, queda confirmado aquí mismo.
  const cobros = await Promise.all(((data || []) as Cobro[]).map(async (c) => {
    if (c.forma !== 'payphone' || c.estado !== 'pendiente' || !c.intentos?.length) return { ...resumen(c), payphone: null }
    const consultas: { referencia: string; http: number | null }[] = []
    const v = await verificarCobro(db, c, (referencia, http) => consultas.push({ referencia, http }))
    return { ...resumen(v), payphone: consultas }
  }))
  return NextResponse.json({ cobros })
}

export async function POST(request: NextRequest) {
  if (!autorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const telefono = String(b.telefono || '').replace(/[^\d+]/g, '')
  const nombre = String(b.nombre || '').trim().slice(0, 120)
  const acuerdoRef = String(b.acuerdo_ref || '').trim().slice(0, 80)
  const anticipo = Number(b.anticipo) || 0
  const cuotas = (Array.isArray(b.cuotas) ? b.cuotas : []).map((q: { monto?: unknown; vence_el?: unknown }) => ({ monto: Number(q?.monto) || 0, vence_el: typeof q?.vence_el === 'string' ? q.vence_el.slice(0, 10) : null }))
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return NextResponse.json({ error: 'Faltan el nombre y el WhatsApp del cliente.' }, { status: 400 })
  if (!acuerdoRef) return NextResponse.json({ error: 'Falta acuerdo_ref.' }, { status: 400 })
  if (anticipo <= 0 && !cuotas.length) return NextResponse.json({ error: 'El acuerdo no trae anticipo ni cuotas.' }, { status: 400 })
  if (cuotas.some((q: { monto: number }) => q.monto <= 0)) return NextResponse.json({ error: 'Cada cuota debe tener monto.' }, { status: 400 })
  try {
    const { lead } = await upsertLeadByPhone({ nombre, telefono, email: String(b.email || '').slice(0, 120) || null, source: 'referido', service_type: 'agente_ia', stage: 'negociacion', temperature: 'caliente', empresa_id: EMPRESA_321 })
    const r = await crearPlanAcuerdo(db321(), {
      leadId: lead.id, linea: 'aiuda', concepto: String(b.concepto || 'Paquete AiUDA').slice(0, 200), acuerdoRef, anticipo, cuotas,
      forma: (b.forma === 'transferencia' ? 'transferencia' : 'payphone') as FormaCobro, fuente: 'creator', creadoPor: 'creator', codigoCatalogo: 'PAQUETE_AIUDA',
    })
    return NextResponse.json({ lead_id: lead.id, existia: r.existia, anticipo: r.anticipo ? resumen(r.anticipo) : null, cuotas: r.cuotas.map(resumen) })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo crear el cobro' }, { status: 400 })
  }
}
