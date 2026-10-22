// Datos de la transferencia para quien decide pagar AHORA desde la landing. Solo se entregan cuando la persona ya completó el diagnóstico, es apta
// para el curso y su inscripción está vigente (48 h); no están en el HTML de la página. Cada vez que se muestran queda anotado en su Actividad.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { completar, precioVigenteDe, registrar } from '@/lib/academy/servidor'
import { cumplePerfil, madurezMaximaDe, madurezMinimaDe } from '@/lib/academy/diagnostico'
import { esGratis } from '@/lib/academy/precios'
import { getTransferencia, transferenciaLista } from '@/lib/academy/plantillas'
import type { Curso } from '@/lib/academy/tipos'
import { limitar } from '@/lib/limite-peticiones'

const UUID = /^[0-9a-f-]{36}$/i

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'academy-transf', 10, 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  const leadId = String(b.lead_id || '')
  if (!UUID.test(leadId)) return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 })
  const db = getServiceClient()
  const { data: lead } = await db.from('academy_leads').select('id,curso_id,nombre,created_at').eq('id', leadId).maybeSingle()
  if (!lead?.curso_id) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  if (Date.now() - new Date(lead.created_at).getTime() > 48 * 3600 * 1000) return NextResponse.json({ error: 'El enlace venció. Escríbenos por WhatsApp.' }, { status: 403 })
  const { data: curso } = await db.from('academy_cursos').select('*').eq('id', lead.curso_id).maybeSingle()
  if (!curso) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  const { data: diag } = await db.from('academy_diagnosticos').select('resultado').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(1)
  if (!diag?.length || !cumplePerfil(diag[0].resultado, madurezMaximaDe(curso.contenido), madurezMinimaDe(curso.contenido))) return NextResponse.json({ error: 'Completa primero el diagnóstico' }, { status: 403 })
  const { vigente } = precioVigenteDe(await completar(curso as Curso))
  if (!vigente || esGratis(vigente.precio)) return NextResponse.json({ error: 'Este curso no requiere pago' }, { status: 400 })
  const t = await getTransferencia()
  if (!transferenciaLista(t)) return NextResponse.json({ error: 'La transferencia todavía no está disponible. Escríbenos por WhatsApp y te ayudamos.' }, { status: 409 })
  const { data: ya } = await db.from('academy_actividades').select('id').eq('lead_id', leadId).eq('type', 'sistema').eq('metadata->>evento', 'vio_transferencia').limit(1)
  if (!ya?.length) await registrar(leadId, 'sistema', `Vio los datos para pagar por transferencia (${vigente.nombre}, ${vigente.precio} USD)`, { evento: 'vio_transferencia', monto: Number(vigente.precio) })
  return NextResponse.json({
    ok: true, monto: Number(vigente.precio), etapa: vigente.nombre, referencia: `ACA-${curso.slug}-${leadId.slice(0, 8)}`,
    banco: t.banco, tipo_cuenta: t.tipo_cuenta, numero: t.numero, titular: t.titular, identificacion: t.identificacion,
  })
}
