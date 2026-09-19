// Panel de Control (solo superadmin): salud del sistema, costos de IA, automatizaciones y auditoría.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { limpiarCache } from '@/lib/automatizaciones'
import { GERENTES } from '@/lib/agente/gerentes'

export const maxDuration = 30
const TOPE = Number(process.env.IA_TOPE_MENSUAL_USD || 50)

async function ping(url: string, nombre: string) {
  const t0 = Date.now()
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(6000), cache: 'no-store' })
    return { nombre, ok: r.ok, estado: r.status, ms: Date.now() - t0 }
  } catch (e: any) {
    return { nombre, ok: false, estado: 0, ms: Date.now() - t0, error: String(e.message).slice(0, 80) }
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (auth?.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo el superadmin' }, { status: 403 })
  const s = getServiceClient()
  const hoy = new Date()
  const inicioMes = new Date(hoy.toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }).slice(0, 8) + '01T00:00:00-05:00').toISOString()
  const hace30 = new Date(Date.now() - 30 * 86400e3).toISOString()
  const hace24 = new Date(Date.now() - 86400e3).toISOString()

  const [salud, uso, autom, notifs, reuniones, pipeline, supervisor, pubs, seguimientos, auditoria] = await Promise.all([
    Promise.all([
      ping(`${process.env.NEXT_PUBLIC_POSTPRO_URL || 'https://postpro.321archlab.com'}/salud`, 'Motor de contenido'),
      ping('https://primary-production-ed243.up.railway.app/healthz', 'n8n (automatizaciones)'),
      ping(`${process.env.CHATWOOT_URL || 'https://chatwoot-production-8564.up.railway.app'}/api`, 'Chatwoot (WhatsApp)'),
    ]),
    s.from('ia_uso').select('modulo,modelo,costo_usd,created_at').gte('created_at', hace30),
    s.from('automatizaciones').select('*').order('nombre'),
    s.from('notificaciones').select('id,nivel,titulo,canal,entrega,leida,created_at,enlace').order('created_at', { ascending: false }).limit(12),
    s.from('reuniones_direccion').select('id,estado,asunto,canal,created_at,duracion_seg').order('created_at', { ascending: false }).limit(6),
    s.from('lead_activities').select('description,created_at').eq('type', 'nota').ilike('description', '🤖 Pipeline%').order('created_at', { ascending: false }).limit(10),
    s.from('lead_activities').select('description,created_at').eq('type', 'nota').ilike('description', '🛡️%').order('created_at', { ascending: false }).limit(10),
    s.from('publicaciones_programadas').select('estado').gte('updated_at', hace30),
    s.from('scheduled_follow_ups').select('status,scheduled_at').gte('scheduled_at', hace30),
    s.from('auditoria').select('actor,accion,tabla,created_at').order('created_at', { ascending: false }).limit(10),
  ])

  const filas = uso.data || []
  const mes = filas.filter((f: any) => f.created_at >= inicioMes)
  const porModulo: Record<string, number> = {}
  for (const f of mes) porModulo[f.modulo] = (porModulo[f.modulo] || 0) + Number(f.costo_usd || 0)
  const porDia: Record<string, number> = {}
  for (const f of filas) {
    const d = new Date(f.created_at).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
    porDia[d] = (porDia[d] || 0) + Number(f.costo_usd || 0)
  }
  const gastoMes = Object.values(porModulo).reduce((a, b) => a + b, 0)

  const estados = (lista: any[], campo: string) => lista.reduce((m: Record<string, number>, x: any) => ({ ...m, [x[campo]]: (m[x[campo]] || 0) + 1 }), {})

  return NextResponse.json({
    salud,
    costos: {
      gasto_mes: Number(gastoMes.toFixed(4)), tope: TOPE, porcentaje: Math.round((gastoMes / TOPE) * 100),
      por_modulo: Object.entries(porModulo).map(([k, v]) => ({ modulo: k, costo: Number(v.toFixed(4)) })).sort((a, b) => b.costo - a.costo),
      por_dia: Object.entries(porDia).map(([fecha, costo]) => ({ fecha, costo: Number(costo.toFixed(4)) })).sort((a, b) => a.fecha.localeCompare(b.fecha)),
      llamadas_ia_mes: mes.length,
    },
    automatizaciones: autom.data || [],
    falta_sql: !!autom.error,
    notificaciones: notifs.data || [],
    reuniones: reuniones.data || [],
    actividad: {
      pipeline: pipeline.data || [],
      supervisor: supervisor.data || [],
      publicaciones: estados(pubs.data || [], 'estado'),
      seguimientos: estados(seguimientos.data || [], 'status'),
      ultimas_24h: (pipeline.data || []).filter((p: any) => p.created_at >= hace24).length,
    },
    auditoria: auditoria.data || [],
    agentes: Object.entries(GERENTES).map(([id, g]: any) => ({ id, cargo: g.cargo, foco: g.foco })),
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
