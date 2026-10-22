// Panel de obras: la foto de todo el portafolio con plata, avance, cobros y alertas.
// Es lo que se ve al entrar a Obras (antes había solo un listado).
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 60
const num = (v: unknown) => Number(v || 0)
const dia = 86400e3

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })

  const [obras, fases, registros, pagos, hitos, tareas, personal] = await Promise.all([
    s.from('obras').select('*').order('created_at', { ascending: false }),
    s.from('obra_fases').select('obra_id,nombre,avance,estado,fecha_fin_estimada'),
    s.from('obra_registros').select('obra_id,monto,fecha,tipo'),
    s.from('obra_pagos').select('obra_id,monto,estado,fecha_vencimiento'),
    s.from('obra_hitos_pago').select('obra_id,monto,avance_requerido,estado,fecha_estimada'),
    s.from('obra_tareas').select('obra_id,nombre,estado,fecha_fin'),
    s.from('obra_personal').select('obra_id,estado'),
  ])

  const porObra = (lista: any[] | null, id: string) => (lista || []).filter((x) => x.obra_id === id)

  const detalle = (obras.data || []).map((o: any) => {
    const f = porObra(fases.data, o.id)
    const avance = f.length ? f.reduce((t, x) => t + num(x.avance), 0) / f.length : num(o.avance_global)
    const gastado = porObra(registros.data, o.id).reduce((t, x) => t + num(x.monto), 0)
      + porObra(pagos.data, o.id).filter((p) => p.estado !== 'anulado').reduce((t, x) => t + num(x.monto), 0)
    const presupuesto = num(o.presupuesto_definitivo) || num(o.presupuesto_preliminar)
    const hitosObra = porObra(hitos.data, o.id)
    const porCobrar = hitosObra.filter((h) => h.estado !== 'cobrado' && num(h.avance_requerido) <= avance).reduce((t, h) => t + num(h.monto), 0)
    const cobrado = hitosObra.filter((h) => h.estado === 'cobrado').reduce((t, h) => t + num(h.monto), 0)
    const atrasadas = porObra(tareas.data, o.id).filter((t) => t.estado !== 'completada' && t.fecha_fin && t.fecha_fin < hoy)
    const vencida = o.fecha_fin_estimada && o.fecha_fin_estimada < hoy && avance < 100 && !['completada', 'cancelada'].includes(o.estado)
    const sobrecosto = presupuesto > 0 && gastado > presupuesto
    const gastoAdelantado = presupuesto > 0 && avance > 0 && gastado / presupuesto > avance / 100 + 0.15

    const alertas: string[] = []
    if (vencida) alertas.push(`Pasó la fecha de entrega (${o.fecha_fin_estimada}) y va en ${avance.toFixed(0)} %`)
    if (sobrecosto) alertas.push(`Gasto por encima del presupuesto: $${gastado.toLocaleString('es-EC')} de $${presupuesto.toLocaleString('es-EC')}`)
    else if (gastoAdelantado) alertas.push('El dinero va más rápido que la obra')
    if (porCobrar > 0) alertas.push(`$${porCobrar.toLocaleString('es-EC')} listos para cobrar según el avance`)
    if (atrasadas.length) alertas.push(`${atrasadas.length} tarea(s) atrasada(s)`)
    if (!presupuesto) alertas.push('Sin presupuesto cargado: no se puede controlar el gasto')

    const semaforo = alertas.some((a) => a.startsWith('Pasó') || a.startsWith('Gasto por encima')) ? 'rojo'
      : alertas.length ? 'amarillo' : 'verde'

    return {
      id: o.id, nombre: o.nombre, ubicacion: o.ubicacion, estado: o.estado,
      avance: Number(avance.toFixed(1)), presupuesto, gastado: Number(gastado.toFixed(2)),
      disponible: Number((presupuesto - gastado).toFixed(2)), por_cobrar: porCobrar, cobrado,
      fecha_inicio: o.fecha_inicio, fecha_fin_estimada: o.fecha_fin_estimada,
      dias_para_entrega: o.fecha_fin_estimada ? Math.round((new Date(o.fecha_fin_estimada).getTime() - Date.now()) / dia) : null,
      tareas_atrasadas: atrasadas.length, personal: porObra(personal.data, o.id).filter((p) => p.estado !== 'inactivo').length,
      fases: f.length, alertas, semaforo,
    }
  })

  const activas = detalle.filter((o) => !['completada', 'cancelada'].includes(o.estado))
  const totales = {
    obras_activas: activas.length,
    presupuesto: Number(activas.reduce((t, o) => t + o.presupuesto, 0).toFixed(2)),
    gastado: Number(activas.reduce((t, o) => t + o.gastado, 0).toFixed(2)),
    por_cobrar: Number(detalle.reduce((t, o) => t + o.por_cobrar, 0).toFixed(2)),
    avance_promedio: activas.length ? Number((activas.reduce((t, o) => t + o.avance, 0) / activas.length).toFixed(1)) : 0,
    en_rojo: detalle.filter((o) => o.semaforo === 'rojo').length,
    personal_en_obra: activas.reduce((t, o) => t + o.personal, 0),
    gasto_ultimos_30: Number((registros.data || []).filter((r: any) => r.fecha && r.fecha >= new Date(Date.now() - 30 * dia).toISOString().slice(0, 10)).reduce((t: number, r: any) => t + num(r.monto), 0).toFixed(2)),
  }

  // Cuanto dato de detalle hay cargado en TODAS las obras. Sin esto la pantalla muestra ceros y
  // parece rota, cuando en realidad el calculo está bien y lo que falta es con qué calcular.
  const cargado = {
    tareas: (tareas.data || []).length,
    hitos: (hitos.data || []).length,
    personal: (personal.data || []).length,
    fases: (fases.data || []).length,
    registros: (registros.data || []).length,
  }
  return NextResponse.json({ totales, obras: detalle, cargado, falta_sql: !!hitos.error || !!tareas.error })
}
