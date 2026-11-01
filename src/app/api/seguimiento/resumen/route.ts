// Resumen del seguimiento automático para «Hoy» y el Panel de Control: lo de AHORA (calculado en vivo) y lo MEDIDO cada mañana a las 8:00 (informes del aprendizaje diario).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 30
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const db = await clienteDe(auth)
  // Hoy, en hora de Ecuador (UTC−5): desde las 00:00 locales.
  const ahora = new Date(), inicioHoy = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate(), 5, 0, 0)); if (inicioHoy > ahora) inicioHoy.setUTCDate(inicioHoy.getUTCDate() - 1)
  const iso = inicioHoy.toISOString(), en24 = new Date(Date.now() + 24 * 3600e3).toISOString()
  const [envHoy, pend, cadencia, citas, prio, informes, reglas, bajasHoy] = await Promise.all([
    db.from('seguimiento_envios').select('estado,respondio_at,plantilla,boton').gte('enviado_at', iso).limit(2000),
    db.from('scheduled_follow_ups').select('id', { count: 'exact', head: true }).eq('status', 'pending').lte('scheduled_at', en24),
    db.from('leads').select('id', { count: 'exact', head: true }).not('secuencia_activa', 'is', null).eq('no_contactar', false),
    db.from('citas').select('id,fecha_hora,estado,leads(nombre,telefono)').in('estado', ['programada', 'confirmada']).gte('fecha_hora', new Date().toISOString()).lte('fecha_hora', en24).order('fecha_hora', { ascending: true }).limit(6),
    db.from('leads').select('id,nombre,telefono,stage,temperature').contains('tags', ['prioridad']).limit(12),
    db.from('mejoras_diarias').select('fecha,metricas,informe,propuestas,hallazgos').order('fecha', { ascending: false }).limit(14),
    db.from('agente_reglas').select('id', { count: 'exact', head: true }).eq('activa', true),
    db.from('leads').select('id', { count: 'exact', head: true }).eq('no_contactar', true).gte('no_contactar_at', iso),
  ])
  const e = envHoy.data || []
  const inf = informes.data || []
  const ultimo = inf[0] || null
  return NextResponse.json({
    sin_tabla: SIN_TABLA(informes.error),
    vivo: {
      enviados_hoy: e.length, respondieron_hoy: e.filter((x) => x.respondio_at).length, botones_hoy: e.filter((x) => x.boton).length,
      por_enviar_24h: pend.count || 0, en_cadencia: cadencia.count || 0, bajas_hoy: bajasHoy.count || 0, reglas_activas: reglas.count || 0,
      citas: (citas.data || []).map((c: any) => ({ id: c.id, fecha_hora: c.fecha_hora, nombre: c.leads?.nombre || '—', telefono: c.leads?.telefono || '' })),
      prioritarios: prio.data || [],
    },
    ultimo: ultimo ? { fecha: ultimo.fecha, informe: ultimo.informe, metricas: ultimo.metricas, hallazgos: ultimo.hallazgos, propuestas_pendientes: (ultimo.propuestas as { estado: string }[]).filter((p) => p.estado === 'pendiente').length, propuestas: ultimo.propuestas } : null,
    serie: inf.slice().reverse().map((i) => ({ fecha: i.fecha, enviados: i.metricas?.enviados || 0, entregados: i.metricas?.entregados || 0, leidos: i.metricas?.leidos || 0, respondieron: i.metricas?.respondieron || 0, fallidos: i.metricas?.fallidos || 0 })),
    por_plantilla: ultimo?.metricas?.por_plantilla || {},
  })
}
