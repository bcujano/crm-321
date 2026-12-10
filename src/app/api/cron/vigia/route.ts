import { esCron, secretoN8n } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { notificar } from '@/lib/notificar'
import { cuentasEnUso, cuentasMeta } from '@/lib/meta-cuentas'
import { vigiaPrecios } from '@/lib/precios/vigia'
import { clienteDeEmpresa } from '@/lib/cliente-empresa'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'

export const maxDuration = 60

// Vigía diario (9:00 Ecuador): detecta lo que merece la atención de dirección y lo escala.
// Regla de Byron: los gerentes solo lo llaman por temas de SU nivel. Por eso lo crítico se agrupa en UNA llamada al día.
const UMBRAL_LEAD_GRANDE = Number(process.env.VIGIA_LEAD_GRANDE_USD || 100000)
const TOPE_IA = Number(process.env.IA_TOPE_MENSUAL_USD || 50)

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  const cabecera = request.headers.get('x-webhook-secret')
  const valido = esCron(bearer) ||
    secretoN8n(cabecera)
  if (!valido) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const s = (await clienteDeEmpresa(EMPRESA_321))
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const hallazgos: string[] = []
  const criticos: string[] = []

  // 1. Oportunidades grandes abandonadas (tema de dirección → llamada).
  const hace5 = new Date(Date.now() - 5 * 86400e3).toISOString()
  const { data: grandes } = await s.from('leads').select('nombre,presupuesto_estimado,ultimo_contacto,stage,servicio_detalle')
    .filter('stage', 'in', '(nuevo,contactado,calificado,cotizado,videollamada,negociacion)')
    .not('es_prueba', 'is', true)
    .gte('presupuesto_estimado', UMBRAL_LEAD_GRANDE).or(`ultimo_contacto.is.null,ultimo_contacto.lt.${hace5}`)
    .order('presupuesto_estimado', { ascending: false }).limit(5)
  if (grandes?.length) {
    const total = grandes.reduce((t, l) => t + Number(l.presupuesto_estimado || 0), 0)
    criticos.push(`${grandes.length} oportunidad(es) grandes sin contacto hace más de 5 días, por $${total.toLocaleString('es-EC')} en total: ` +
      grandes.map((l) => `${l.nombre} ($${Number(l.presupuesto_estimado).toLocaleString('es-EC')}, ${l.stage})`).join('; '))
  }

  // 2. Gasto anormal en Meta Ads, cuenta por cuenta (las en uso): ayer más del doble del promedio de los 7 días previos (y más de $20).
  try {
    const token = process.env.META_PAGE_ACCESS_TOKEN
    const nombres = Object.fromEntries((await cuentasMeta().catch(() => [])).map((c) => [c.id, c.nombre]))
    for (const cuenta of await cuentasEnUso()) {
      const r = await (await fetch(`https://graph.facebook.com/v22.0/${cuenta}/insights?date_preset=last_7d&time_increment=1&fields=spend&access_token=${token}`)).json()
      const dias = (r.data || []).map((d: any) => Number(d.spend || 0))
      if (dias.length < 3) continue
      const ayer = dias[dias.length - 1], previos = dias.slice(0, -1)
      const prom = previos.reduce((a: number, b: number) => a + b, 0) / previos.length
      if (ayer > 20 && ayer > prom * 2) criticos.push(`Meta Ads (${nombres[cuenta] || cuenta}) gastó $${ayer.toFixed(2)} ayer, más del doble del promedio ($${prom.toFixed(2)} al día).`)
    }
  } catch { /* sin datos de Meta no se alerta */ }

  // 3. Obras atrasadas (WhatsApp).
  const { data: obras } = await s.from('obras').select('id,nombre,avance_global,fecha_fin_estimada,estado').lt('fecha_fin_estimada', hoy).lt('avance_global', 100).neq('estado', 'completada')
  for (const o of obras || []) {
    const r = await notificar({ nivel: 'importante', departamento: 'obras', titulo: `Obra atrasada: ${o.nombre}`, clave: `vigia-obra-${o.id}-${hoy}`,
      detalle: `Debía terminar el ${o.fecha_fin_estimada} y va en ${Number(o.avance_global || 0)} %.`, enlace: `/obras/${o.id}` })
    if (!('duplicada' in r)) hallazgos.push(`obra ${o.nombre}`)
  }

  // 4. Publicaciones o generaciones con error en las últimas 24 h (WhatsApp).
  const { data: fallidas } = await s.from('publicaciones_programadas').select('tipo,propiedad_nombre,estado,error_mensaje')
    .in('estado', ['error', 'error_generacion']).gte('updated_at', new Date(Date.now() - 86400e3).toISOString())
  if (fallidas?.length) {
    await notificar({ nivel: 'importante', departamento: 'marketing', titulo: `${fallidas.length} pieza(s) de contenido con error`, clave: `vigia-pubs-${hoy}`,
      detalle: fallidas.slice(0, 5).map((f) => `• ${f.tipo} ${f.propiedad_nombre}: ${(f.error_mensaje || '').slice(0, 90)}`).join('\n'), enlace: '/marketing-ia?seccion=contenido' })
    hallazgos.push('publicaciones con error')
  }

  // 5. Tope de gasto de IA al 80 % (WhatsApp, una vez al mes).
  const inicioMes = new Date(`${hoy.slice(0, 8)}01T00:00:00-05:00`).toISOString()
  const { data: uso } = await s.from('ia_uso').select('costo_usd').gte('created_at', inicioMes)
  const gasto = (uso || []).reduce((t, u) => t + Number(u.costo_usd || 0), 0)
  if (gasto >= TOPE_IA * 0.8) {
    await notificar({ nivel: 'importante', departamento: 'general', titulo: `IA al ${Math.round((gasto / TOPE_IA) * 100)} % del tope mensual`, clave: `vigia-ia-${hoy.slice(0, 7)}`,
      detalle: `Van $${gasto.toFixed(2)} de $${TOPE_IA} este mes.` })
    hallazgos.push('tope IA')
  }

  // 6. Leads sin agente (campana).
  const { count: sinAgente } = await s.from('leads').select('id', { count: 'exact', head: true }).is('agent_id', null)
    .filter('stage', 'in', '(nuevo,contactado,calificado,cotizado,videollamada,negociacion)')
  if (sinAgente) await notificar({ nivel: 'info', departamento: 'ventas', titulo: `${sinAgente} lead(s) sin agente asignado`, clave: `vigia-sinagente-${hoy}`, enlace: '/leads' })

  // 7. Vigía de precios (campana): todo precio visible contra la Lista de precios, con el lugar exacto (docs/47 §3).
  let precios = 0
  try {
    const { hallazgos: hp } = await vigiaPrecios()
    precios = hp.length
    if (hp.length) {
      await notificar({ nivel: 'importante', departamento: 'marketing', titulo: `${hp.length} precio(s) no cuadran con la Lista de precios`, clave: `vigia-precios-${hoy}`,
        detalle: hp.slice(0, 8).map((h) => `• ${h.lugar}: ${h.detalle}`).join('\n') + (hp.length > 8 ? `\n… y ${hp.length - 8} más` : ''), enlace: '/precios' })
      hallazgos.push('precios desfasados')
    }
  } catch { /* si la lista no se puede leer, no se juzga nada */ }

  // Lo crítico: UNA sola llamada del Gerente General con todo junto.
  if (criticos.length) {
    await notificar({
      nivel: 'critica', departamento: 'general', titulo: criticos.length === 1 ? 'Tema urgente de dirección' : `${criticos.length} temas urgentes de dirección`,
      detalle: criticos.join(' | '), clave: `vigia-critico-${hoy}`,
      opciones: 'Para cada tema, pregunta si lo asigno a un agente, lo gestiono yo (el sistema) o lo dejamos. Recomienda asignar las oportunidades grandes hoy mismo.',
    })
  }

  return NextResponse.json({ ok: true, fecha: hoy, criticos, avisos: hallazgos, sin_agente: sinAgente || 0, precios_desfasados: precios })
}
