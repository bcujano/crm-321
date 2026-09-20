// Panel de Control: la radiografía completa del sistema para el superadmin.
// Ventas, marketing, obras, inmuebles, voz, WhatsApp, IA, automatizaciones, salud e incidencias.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { limpiarCache } from '@/lib/automatizaciones'
import { GERENTES } from '@/lib/agente/gerentes'

export const maxDuration = 60
const TOPE = Number(process.env.IA_TOPE_MENSUAL_USD || 50)
const dia = 86400e3
const num = (v: unknown) => Number(v || 0)
const r2 = (n: number) => Number(Number(n || 0).toFixed(2))

async function ping(url: string, nombre: string) {
  const t0 = Date.now()
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(6000), cache: 'no-store' })
    return { nombre, ok: r.ok, estado: r.status, ms: Date.now() - t0 }
  } catch (e: any) {
    return { nombre, ok: false, estado: 0, ms: Date.now() - t0, error: String(e.message).slice(0, 60) }
  }
}

/** Cuenta filas sin traerlas: sirve para ver el tamaño real del sistema. */
async function contar(tabla: string, filtro?: (q: any) => any) {
  try {
    const s = getServiceClient()
    let q = s.from(tabla).select('id', { count: 'exact', head: true })
    if (filtro) q = filtro(q)
    const { count } = await q
    return count || 0
  } catch { return 0 }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin' }, { status: 403 })
  const s = getServiceClient()
  const ahora = Date.now()
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
  const inicioMes = new Date(hoy.slice(0, 8) + '01T00:00:00-05:00').toISOString()
  const desde = (d: number) => new Date(ahora - d * dia).toISOString()

  const [
    salud, uso, autom, notifs, reuniones, pipelineIA, supervisorIA, pubs, seguimientos, auditoria,
    leads, actividades, citas, obras, propiedades, catalogo, avaluos, documentos, prospectos, noticias,
    llamadas, conversaciones, reservas, campanas,
  ] = await Promise.all([
    Promise.all([
      ping(`${process.env.NEXT_PUBLIC_POSTPRO_URL || 'https://postpro.321archlab.com'}/salud`, 'Motor de contenido'),
      ping('https://primary-production-ed243.up.railway.app/healthz', 'n8n (automatizaciones)'),
      ping(`${process.env.CHATWOOT_URL || 'https://chatwoot-production-8564.up.railway.app'}/api`, 'Chatwoot (WhatsApp)'),
      ping('https://api.retellai.com/', 'Retell (voz)'),
    ]),
    s.from('ia_uso').select('modulo,modelo,costo_usd,tokens_entrada,tokens_salida,created_at').gte('created_at', desde(60)),
    s.from('automatizaciones').select('*').order('nombre'),
    s.from('notificaciones').select('id,nivel,titulo,canal,entrega,leida,created_at,enlace').order('created_at', { ascending: false }).limit(15),
    s.from('reuniones_direccion').select('id,estado,asunto,canal,created_at,duracion_seg,decisiones').order('created_at', { ascending: false }).limit(8),
    s.from('lead_activities').select('description,created_at').eq('type', 'nota').ilike('description', '🤖 Pipeline%').order('created_at', { ascending: false }).limit(12),
    s.from('lead_activities').select('description,created_at').eq('type', 'nota').ilike('description', '🛡️%').order('created_at', { ascending: false }).limit(12),
    s.from('publicaciones_programadas').select('estado,fecha_programada,updated_at').gte('updated_at', desde(60)),
    s.from('scheduled_follow_ups').select('status,scheduled_at,sequence_id').gte('scheduled_at', desde(60)),
    s.from('auditoria').select('actor,accion,tabla,created_at').order('created_at', { ascending: false }).limit(12),
    s.from('leads').select('stage,temperature,source,service_type,presupuesto_estimado,created_at,ultimo_inbound_at,agent_id,fecha_cierre,monto_cerrado'),
    s.from('lead_activities').select('type,created_at').gte('created_at', desde(30)),
    s.from('citas').select('estado,fecha_hora,tipo').gte('fecha_hora', desde(30)),
    s.from('obras').select('estado,avance_global,presupuesto_definitivo,presupuesto_preliminar,fecha_fin_estimada'),
    s.from('properties').select('id,estado,precio_venta,tipo'),
    s.from('catalogo_321').select('id,activo'),
    s.from('avaluos').select('id,tipo,estado,valor_sugerido,created_at'),
    s.from('documentos_generados').select('id,tipo,created_at'),
    s.from('prospectos').select('id,estado,puntaje,created_at'),
    s.from('noticias').select('id,fecha,relevancia,categoria'),
    s.from('lead_activities').select('type,description,metadata,created_at').eq('type', 'llamada_ia').gte('created_at', desde(60)),
    s.from('agente_conversaciones').select('id,departamento,created_at'),
    s.from('reservas').select('id,check_in,check_out,monto_total,plataforma').gte('check_in', desde(60)),
    s.from('campanas_meta').select('id,estado,presupuesto_diario,metricas').limit(50),
  ])

  // ── IA: costo por día, por módulo y por modelo.
  const filas = uso.data || []
  const mes = filas.filter((f: any) => f.created_at >= inicioMes)
  const agrupar = (lista: any[], clave: string) => lista.reduce((m: Record<string, number>, f: any) => ({ ...m, [f[clave]]: r2((m[f[clave]] || 0) + num(f.costo_usd)) }), {})
  const porDia: Record<string, number> = {}
  const tokensPorDia: Record<string, number> = {}
  for (const f of filas) {
    const d = new Date(f.created_at).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
    porDia[d] = r2((porDia[d] || 0) + num(f.costo_usd))
    tokensPorDia[d] = (tokensPorDia[d] || 0) + num(f.tokens_entrada) + num(f.tokens_salida)
  }
  const gastoMes = r2(mes.reduce((t: number, f: any) => t + num(f.costo_usd), 0))

  // ── Ventas.
  const L = leads.data || []
  const abiertos = L.filter((l: any) => !String(l.stage).startsWith('cerrado'))
  const cuenta = (lista: any[], campo: string) => lista.reduce((m: Record<string, number>, x: any) => ({ ...m, [x[campo] || 'sin dato']: (m[x[campo] || 'sin dato'] || 0) + 1 }), {})
  const nuevos30 = L.filter((l: any) => l.created_at >= desde(30)).length
  const nuevos7 = L.filter((l: any) => l.created_at >= desde(7)).length
  const ganados = L.filter((l: any) => l.stage === 'cerrado_ganado')
  const ventas = {
    total: L.length, abiertos: abiertos.length, nuevos_30: nuevos30, nuevos_7: nuevos7,
    por_etapa: cuenta(L, 'stage'), por_temperatura: cuenta(L, 'temperature'), por_origen: cuenta(L, 'source'), por_servicio: cuenta(L, 'service_type'),
    pipeline_usd: r2(abiertos.reduce((t: number, l: any) => t + num(l.presupuesto_estimado), 0)),
    ganados: ganados.length, ingresos: r2(ganados.reduce((t: number, l: any) => t + num(l.monto_cerrado), 0)),
    conversion_pct: L.length ? r2((ganados.length / L.length) * 100) : 0,
    sin_agente: L.filter((l: any) => !l.agent_id).length,
    calientes_sin_contacto: L.filter((l: any) => l.temperature === 'caliente' && (!l.ultimo_inbound_at || l.ultimo_inbound_at < desde(2))).length,
    inbound_7: L.filter((l: any) => l.ultimo_inbound_at && l.ultimo_inbound_at >= desde(7)).length,
  }

  // ── Actividad del CRM en 30 días.
  const A = actividades.data || []
  const actividad30 = cuenta(A, 'type')

  // ── Obras, inmuebles, Airbnb y marketing.
  const O = obras.data || []
  const obrasActivas = O.filter((o: any) => !['completada', 'cancelada'].includes(o.estado))
  const P = pubs.data || []
  const SF = seguimientos.data || []
  const LL = llamadas.data || []
  const llamadasOk = LL.filter((l: any) => num(l.metadata?.duration_ms) > 20000)
  const R = reservas.data || []

  const modulos = {
    obras: {
      total: O.length, activas: obrasActivas.length,
      avance_promedio: obrasActivas.length ? r2(obrasActivas.reduce((t: number, o: any) => t + num(o.avance_global), 0) / obrasActivas.length) : 0,
      presupuesto_activo: r2(obrasActivas.reduce((t: number, o: any) => t + (num(o.presupuesto_definitivo) || num(o.presupuesto_preliminar)), 0)),
      vencidas: obrasActivas.filter((o: any) => o.fecha_fin_estimada && o.fecha_fin_estimada < hoy).length,
    },
    inmuebles: { propiedades: (propiedades.data || []).length, disponibles: (propiedades.data || []).filter((p: any) => p.estado === 'disponible').length, catalogo: (catalogo.data || []).length, valor_cartera: r2((propiedades.data || []).reduce((t: number, p: any) => t + num(p.precio_venta), 0)) },
    airbnb: { reservas_60: R.length, ingresos_60: r2(R.reduce((t: number, x: any) => t + num(x.monto_total), 0)) },
    marketing: {
      piezas_60: P.length, publicadas: P.filter((x: any) => x.estado === 'publicado').length,
      por_generar: P.filter((x: any) => x.estado === 'por_generar').length, con_error: P.filter((x: any) => String(x.estado).includes('error')).length,
      campanas: (campanas.data || []).length, campanas_activas: (campanas.data || []).filter((c: any) => c.estado === 'activa' || c.estado === 'ACTIVE').length,
      presupuesto_diario: r2((campanas.data || []).reduce((t: number, c: any) => t + num(c.presupuesto_diario), 0)),
    },
    seguimientos: { total_60: SF.length, pendientes: SF.filter((x: any) => x.status === 'pending').length, enviados: SF.filter((x: any) => x.status === 'sent').length, fallidos: SF.filter((x: any) => x.status === 'failed').length, cancelados: SF.filter((x: any) => x.status === 'cancelled').length },
    voz: { llamadas_60: LL.length, conectadas: llamadasOk.length, minutos: r2(LL.reduce((t: number, l: any) => t + num(l.metadata?.duration_ms) / 60000, 0)), reuniones: (reuniones.data || []).length },
    mercado: { avaluos: (avaluos.data || []).filter((a: any) => a.tipo !== 'estudio_mercado').length, estudios: (avaluos.data || []).filter((a: any) => a.tipo === 'estudio_mercado').length, documentos: (documentos.data || []).length, noticias: (noticias.data || []).length },
    prospeccion: { total: (prospectos.data || []).length, nuevos: (prospectos.data || []).filter((p: any) => p.estado === 'nuevo').length, convertidos: (prospectos.data || []).filter((p: any) => p.estado === 'convertido').length },
    agentes_ia: { conversaciones: (conversaciones.data || []).length, por_departamento: cuenta(conversaciones.data || [], 'departamento') },
  }

  // ── Incidencias: lo que hay que mirar hoy.
  const incidencias: { nivel: 'alta' | 'media'; texto: string; enlace?: string }[] = []
  if (ventas.calientes_sin_contacto) incidencias.push({ nivel: 'alta', texto: `${ventas.calientes_sin_contacto} lead(s) caliente(s) sin contacto en 48 h`, enlace: '/leads' })
  if (modulos.seguimientos.fallidos) incidencias.push({ nivel: 'media', texto: `${modulos.seguimientos.fallidos} seguimiento(s) fallidos`, enlace: '/follow-ups' })
  if (modulos.marketing.con_error) incidencias.push({ nivel: 'media', texto: `${modulos.marketing.con_error} pieza(s) de contenido con error`, enlace: '/marketing-ia' })
  if (modulos.obras.vencidas) incidencias.push({ nivel: 'alta', texto: `${modulos.obras.vencidas} obra(s) pasadas de fecha`, enlace: '/obras' })
  if (ventas.sin_agente) incidencias.push({ nivel: 'media', texto: `${ventas.sin_agente} lead(s) sin agente asignado`, enlace: '/leads' })
  if (gastoMes >= TOPE * 0.8) incidencias.push({ nivel: 'alta', texto: `Gasto de IA al ${Math.round((gastoMes / TOPE) * 100)}% del tope` })
  for (const sv of salud) if (!sv.ok) incidencias.push({ nivel: 'alta', texto: `${sv.nombre} no responde` })

  return NextResponse.json({
    salud,
    costos: {
      gasto_mes: gastoMes, tope: TOPE, porcentaje: Math.round((gastoMes / TOPE) * 100),
      por_modulo: Object.entries(agrupar(mes, 'modulo')).map(([modulo, costo]) => ({ modulo, costo })).sort((a: any, b: any) => b.costo - a.costo),
      por_modelo: Object.entries(agrupar(mes, 'modelo')).map(([modelo, costo]) => ({ modelo, costo })).sort((a: any, b: any) => b.costo - a.costo),
      por_dia: Object.entries(porDia).map(([fecha, costo]) => ({ fecha, costo, tokens: tokensPorDia[fecha] || 0 })).sort((a, b) => a.fecha.localeCompare(b.fecha)),
      llamadas_ia_mes: mes.length, tokens_mes: mes.reduce((t: number, f: any) => t + num(f.tokens_entrada) + num(f.tokens_salida), 0),
      proyeccion_mes: r2((gastoMes / Math.max(1, new Date().getDate())) * 30),
    },
    ventas, actividad30, modulos, incidencias,
    automatizaciones: autom.data || [], falta_sql: !!autom.error,
    notificaciones: notifs.data || [], reuniones: reuniones.data || [],
    actividad: { pipeline: pipelineIA.data || [], supervisor: supervisorIA.data || [], ultimas_24h: (pipelineIA.data || []).filter((p: any) => p.created_at >= desde(1)).length },
    auditoria: auditoria.data || [],
    agentes: Object.entries(GERENTES).map(([id, g]: any) => ({ id, cargo: g.cargo, foco: g.foco })),
    base_datos: {
      leads: L.length, actividades_30: A.length, citas_30: (citas.data || []).length,
      publicaciones: P.length, seguimientos: SF.length, avaluos: (avaluos.data || []).length,
      prospectos: (prospectos.data || []).length, noticias: (noticias.data || []).length, documentos: (documentos.data || []).length,
    },
  })
}

/** Encender o apagar una automatización (o cambiar sus límites). */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin' }, { status: 403 })
  const b = await request.json()
  if (!b.clave) return NextResponse.json({ error: 'Falta la clave' }, { status: 400 })
  const s = getServiceClient()
  const cambios: Record<string, unknown> = { actualizado_por: auth.agent.id, updated_at: new Date().toISOString() }
  if (typeof b.activa === 'boolean') cambios.activa = b.activa
  if (b.config) cambios.config = b.config
  const { data, error } = await s.from('automatizaciones').update(cambios).eq('clave', b.clave).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  const accion = 'automatizacion ' + (b.activa ? 'encendida' : 'apagada') + ': ' + b.clave
  await s.from('auditoria').insert({ actor: 'humano', actor_id: auth.agent.id, accion, tabla: 'automatizaciones', despues: cambios })
  limpiarCache()
  return NextResponse.json({ automatizacion: data })
}
