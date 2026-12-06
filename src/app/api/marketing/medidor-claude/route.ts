// Medidor de uso de Claude en la creación de contenido (2026-11-16): lo que anotó el estudio después de cada corrida de Claude Code
// (estudio_estado «uso_claude»), la pausa por el límite del plan y el gasto con llave del mes (ia_uso, modelos de Claude).
// Las cuentas las hace lib/medidor-claude.ts; aquí solo se leen los datos. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { calcularMedidor, corridasDeEventos, gastoPorProveedor, inicioDelMes, type EventoPieza, type ValorUso } from '@/lib/medidor-claude'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const ahora = new Date()
  const desde8 = new Date(ahora.getTime() - 8 * 24 * 3600_000).toISOString()
  const [estado, ia, iaOtros, ev] = await Promise.all([
    db.from('estudio_estado').select('clave,valor').in('clave', ['uso_claude', 'estudio_local', 'limites_plan']),
    db.from('ia_uso').select('modelo,tokens_entrada,tokens_salida,costo_usd').ilike('modelo', 'claude%').gte('created_at', inicioDelMes(ahora).toISOString()).limit(20000),
    // Gasto con llave de los otros proveedores (solo modelo y costo, tope de filas para cuidar el disco)
    db.from('ia_uso').select('modelo,costo_usd').not('modelo', 'ilike', 'claude%').gte('created_at', inicioDelMes(ahora).toISOString()).limit(5000),
    // Lo que el estudio ya hizo antes de anotar tokens: inicio y fin de cada pieza (publicaciones_eventos)
    db.from('publicaciones_eventos').select('pieza_id,tipo,detalle,created_at').in('tipo', ['generando', 'entregada', 'error']).gte('created_at', desde8).order('created_at').limit(5000),
  ])
  const eventos = (ev.data || []) as EventoPieza[]
  const ids = [...new Set(eventos.map((e) => e.pieza_id))]
  const { data: piezas } = ids.length ? await db.from('publicaciones_programadas').select('id,tipo,parametros').in('id', ids) : { data: [] }
  const tipos = new Map(((piezas || []) as { id: string; tipo?: string; parametros?: { motor_imagen?: string } }[])
    .map((p) => [p.id, p.parametros?.motor_imagen === 'carrusel' || p.tipo === 'carrusel' ? 'carrusel' : 'reel']))
  const historicas = corridasDeEventos(eventos, (id) => tipos.get(id) || 'reel')
  const filas = (estado.data || []) as { clave: string; valor: Record<string, unknown> | null }[]
  const uso = (filas.find((f) => f.clave === 'uso_claude')?.valor || {}) as ValorUso
  const local = (filas.find((f) => f.clave === 'estudio_local')?.valor || {}) as { pausa_plan_hasta?: string | null }
  const medidor = calcularMedidor(uso, local, ia.data || [], ahora, historicas)
  const desde7 = ahora.getTime() - 7 * 24 * 3600_000
  const medidas = uso.corridas || []
  const corridas7d = [...medidas, ...historicas.filter((h) => !medidas.some((c) => c.pieza === h.pieza && Math.abs(Date.parse(c.at) - Date.parse(h.at)) < 30 * 60_000))]
    .filter((c) => Date.parse(c.at) > desde7)
  return NextResponse.json({ medidor, corridas7d, limites_plan: filas.find((f) => f.clave === 'limites_plan')?.valor ?? null, proveedores_mes: gastoPorProveedor([...(ia.data || []), ...(iaOtros.data || [])]) })
}
