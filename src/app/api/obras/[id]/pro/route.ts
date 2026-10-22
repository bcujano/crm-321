// Obras pro: cronograma con ruta crítica, cronograma de desembolsos, control de gastos, nómina y
// plan de acción semanal. Los números son determinísticos; la IA solo redacta el plan y propone tareas.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { EMPRESA } from '@/lib/empresa'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 90
const dia = 86400e3
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
const num = (v: unknown) => Number(v || 0)

/** Ruta crítica: camino más largo en días siguiendo `depende_de`. Sin dependencias, la más larga manda. */
function rutaCritica(tareas: any[]) {
  const porId = new Map(tareas.map((t) => [t.id, t]))
  const memo = new Map<string, number>()
  const largo = (id: string, visitados = new Set<string>()): number => {
    if (memo.has(id)) return memo.get(id)!
    if (visitados.has(id)) return 0            // ciclo: se corta
    visitados.add(id)
    const t = porId.get(id)
    if (!t) return 0
    const propia = num(t.duracion_dias) || Math.max(1, Math.round((new Date(t.fecha_fin || t.fecha_inicio || Date.now()).getTime() - new Date(t.fecha_inicio || Date.now()).getTime()) / dia))
    const previas = (t.depende_de || []).map((d: string) => largo(d, new Set(visitados)))
    const v = propia + Math.max(0, ...previas, 0)
    memo.set(id, v)
    return v
  }
  const largos = tareas.map((t) => ({ id: t.id, total: largo(t.id) }))
  const max = Math.max(0, ...largos.map((l) => l.total))
  const criticas = new Set(largos.filter((l) => l.total === max && max > 0).map((l) => l.id))
  // Todo lo que alimenta a una tarea crítica también lo es.
  let cambio = true
  while (cambio) {
    cambio = false
    for (const t of tareas) {
      if (!criticas.has(t.id)) continue
      for (const d of t.depende_de || []) if (!criticas.has(d) && porId.has(d)) { criticas.add(d); cambio = true }
    }
  }
  return { duracion_total_dias: max, criticas: [...criticas] }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  const s = (await clienteDe(auth))

  const [obra, fases, tareas, hitos, compras, nomina, registros, pagos, personal, asistencia, entregas, proveedores, checklists] = await Promise.all([
    s.from('obras').select('*').eq('id', id).single(),
    s.from('obra_fases').select('*').eq('obra_id', id).order('orden'),
    s.from('obra_tareas').select('*').eq('obra_id', id).order('fecha_inicio'),
    s.from('obra_hitos_pago').select('*').eq('obra_id', id).order('fecha_estimada'),
    s.from('obra_compras').select('*').eq('obra_id', id).order('created_at', { ascending: false }),
    s.from('obra_nomina').select('*').eq('obra_id', id).order('periodo_fin', { ascending: false }),
    s.from('obra_registros').select('*').eq('obra_id', id).order('fecha', { ascending: false }),
    s.from('obra_pagos').select('*').eq('obra_id', id).order('fecha', { ascending: false }),
    s.from('obra_personal').select('*').eq('obra_id', id),
    s.from('obra_asistencia').select('*').eq('obra_id', id).order('fecha', { ascending: false }).limit(400),
    s.from('obra_entregas').select('*').eq('obra_id', id).order('fecha_programada'),
    s.from('obra_proveedores').select('id,nombre,rubro,estado').eq('obra_id', id),
    s.from('obra_checklists').select('completado').eq('obra_id', id),
  ])
  if (!obra.data) return NextResponse.json({ error: 'Obra no encontrada' }, { status: 404 })
  if (tareas.error || hitos.error) return NextResponse.json({ falta_sql: true, obra: obra.data })

  const T = tareas.data || [], H = hitos.data || [], R = registros.data || [], P = pagos.data || []
  const f = hoy()
  const avance = (fases.data || []).length ? (fases.data || []).reduce((t, x) => t + num(x.avance), 0) / (fases.data || []).length : num(obra.data.avance_global)

  // Dinero: presupuesto vs gastado (bitácora con monto + pagos a proveedores + nómina pagada + compras recibidas).
  const gastoRegistros = R.reduce((t, x) => t + num(x.monto), 0)
  const gastoPagos = P.filter((x) => x.estado !== 'anulado').reduce((t, x) => t + num(x.monto), 0)
  const gastoNomina = (nomina.data || []).filter((x) => x.estado === 'pagada').reduce((t, x) => t + num(x.neto), 0)
  const gastoCompras = (compras.data || []).filter((x) => ['recibida', 'conciliada'].includes(x.estado)).reduce((t, x) => t + num(x.total), 0)
  const gastado = gastoRegistros + gastoPagos + gastoNomina + gastoCompras
  const presupuesto = num(obra.data.presupuesto_definitivo) || num(obra.data.presupuesto_preliminar)

  // Curva de gasto acumulado por semana (para ver el ritmo real).
  const porSemana: Record<string, number> = {}
  for (const x of [...R.map((r) => ({ fecha: r.fecha, monto: num(r.monto) })), ...P.map((p) => ({ fecha: p.fecha, monto: num(p.monto) }))]) {
    if (!x.fecha || !x.monto) continue
    const d = new Date(x.fecha); const lunes = new Date(d.getTime() - ((d.getDay() + 6) % 7) * dia).toISOString().slice(0, 10)
    porSemana[lunes] = (porSemana[lunes] || 0) + x.monto
  }
  let acum = 0
  const curva = Object.entries(porSemana).sort().map(([semana, monto]) => ({ semana, monto: Number(monto.toFixed(2)), acumulado: Number((acum += monto).toFixed(2)) }))

  // Cronograma.
  const critica = rutaCritica(T)
  const atrasadas = T.filter((t) => t.estado !== 'completada' && t.fecha_fin && t.fecha_fin < f)
  const estaSemana = T.filter((t) => t.estado !== 'completada' && t.fecha_inicio && t.fecha_inicio <= new Date(Date.now() + 7 * dia).toISOString().slice(0, 10))

  // Desembolsos: hitos ya alcanzados por avance y todavía sin cobrar.
  const porCobrar = H.filter((h) => h.estado !== 'cobrado' && num(h.avance_requerido) <= avance)
  const vencidos = H.filter((h) => h.estado !== 'cobrado' && h.fecha_estimada && h.fecha_estimada < f)
  const cobrado = H.filter((h) => h.estado === 'cobrado').reduce((t, x) => t + num(x.monto), 0)

  const alertas: string[] = []
  if (atrasadas.length) alertas.push(`${atrasadas.length} tarea(s) atrasada(s): ${atrasadas.slice(0, 3).map((t) => t.nombre).join(', ')}`)
  if (porCobrar.length) alertas.push(`Hay $${porCobrar.reduce((t, h) => t + num(h.monto), 0).toLocaleString('es-EC')} por cobrar: el avance ya alcanzó ese hito`)
  if (vencidos.length) alertas.push(`${vencidos.length} hito(s) de pago vencido(s)`)
  if (presupuesto && gastado > presupuesto * 0.9) alertas.push(`El gasto va en ${Math.round((gastado / presupuesto) * 100)}% del presupuesto`)
  if (presupuesto && avance > 0 && gastado / presupuesto > avance / 100 + 0.15) alertas.push('El dinero va más rápido que la obra: gasto por encima del avance')

  // ── Indicadores de obra que pide un constructor de una sola mirada.
  const F = fases.data || []
  const hoyMs = Date.now()
  const inicio = obra.data.fecha_inicio ? new Date(obra.data.fecha_inicio).getTime() : null
  const finPlan = obra.data.fecha_fin_estimada ? new Date(obra.data.fecha_fin_estimada).getTime() : null
  // Avance planificado: cuánto debería llevar según el calendario (regla de tres sobre el plazo).
  const avancePlanificado = inicio && finPlan && finPlan > inicio
    ? Math.max(0, Math.min(100, ((hoyMs - inicio) / (finPlan - inicio)) * 100)) : null
  const ritmo = inicio && avance > 0 ? avance / Math.max(1, (hoyMs - inicio) / dia) : null      // % por día
  const diasRestantes = ritmo && avance < 100 ? Math.round((100 - avance) / ritmo) : null
  const finProyectado = diasRestantes != null ? new Date(hoyMs + diasRestantes * dia).toISOString().slice(0, 10) : null
  const costoFinal = avance > 0 ? Number(((gastado / avance) * 100).toFixed(2)) : null
  const desvioCosto = costoFinal && presupuesto ? Number((((costoFinal - presupuesto) / presupuesto) * 100).toFixed(1)) : null
  const gastoDesde = (dias: number) => [...R, ...P].filter((x: any) => x.fecha && x.fecha >= new Date(hoyMs - dias * dia).toISOString().slice(0, 10))
    .reduce((t: number, x: any) => t + num(x.monto), 0)

  const E = entregas.data || []
  const entregasPendientes = E.filter((e: any) => e.estado !== 'recibida' && e.fecha_programada)
  const pagosPorVencer = P.filter((p: any) => p.estado === 'pendiente' && p.fecha_vencimiento)
  const CH = checklists.data || []
  const proximos7 = new Date(hoyMs + 7 * dia).toISOString().slice(0, 10)

  const indicadores = {
    avance_planificado: avancePlanificado != null ? Number(avancePlanificado.toFixed(1)) : null,
    desvio_avance: avancePlanificado != null ? Number((avance - avancePlanificado).toFixed(1)) : null,
    ritmo_pct_dia: ritmo ? Number(ritmo.toFixed(3)) : null,
    dias_restantes: diasRestantes, fecha_fin_proyectada: finProyectado,
    dias_para_entrega: finPlan ? Math.round((finPlan - hoyMs) / dia) : null,
    atraso_proyectado_dias: finProyectado && finPlan ? Math.round((new Date(finProyectado).getTime() - finPlan) / dia) : null,
    costo_final_proyectado: costoFinal, desvio_costo_pct: desvioCosto,
    costo_por_m2: num(obra.data.metros_cuadrados) > 0 ? Number((gastado / num(obra.data.metros_cuadrados)).toFixed(2)) : null,
    presupuesto_por_m2: num(obra.data.metros_cuadrados) > 0 && presupuesto ? Number((presupuesto / num(obra.data.metros_cuadrados)).toFixed(2)) : null,
    gasto_7_dias: Number(gastoDesde(7).toFixed(2)), gasto_30_dias: Number(gastoDesde(30).toFixed(2)),
    personal_activo: (personal.data || []).filter((x: any) => x.estado !== 'inactivo').length,
    costo_diario_personal: (personal.data || []).filter((x: any) => x.estado !== 'inactivo').reduce((t: number, x: any) => t + num(x.costo_diario), 0),
    jornales_30_dias: (asistencia.data || []).filter((a: any) => a.fecha >= new Date(hoyMs - 30 * dia).toISOString().slice(0, 10)).reduce((t: number, a: any) => t + num(a.horas), 0) / 8,
    proveedores: (proveedores.data || []).length,
    entregas_pendientes: entregasPendientes.length,
    entregas_atrasadas: entregasPendientes.filter((e: any) => e.fecha_programada < f).length,
    pagos_por_vencer: pagosPorVencer.filter((p: any) => p.fecha_vencimiento <= proximos7).length,
    pagos_vencidos: pagosPorVencer.filter((p: any) => p.fecha_vencimiento < f).length,
    monto_pagos_pendientes: Number(pagosPorVencer.reduce((t: number, p: any) => t + num(p.monto), 0).toFixed(2)),
    checklists_cumplidos: CH.filter((c: any) => c.completado).length, checklists_total: CH.length,
    compras_abiertas: (compras.data || []).filter((c: any) => !['recibida', 'conciliada'].includes(c.estado)).length,
  }

  if (indicadores.desvio_avance != null && indicadores.desvio_avance < -10) alertas.push(`La obra va ${Math.abs(indicadores.desvio_avance).toFixed(0)} puntos por debajo de lo planificado`)
  if (indicadores.entregas_atrasadas) alertas.push(`${indicadores.entregas_atrasadas} entrega(s) de material atrasada(s)`)
  if (indicadores.pagos_vencidos) alertas.push(`${indicadores.pagos_vencidos} pago(s) a proveedor vencido(s)`)
  if (indicadores.atraso_proyectado_dias != null && indicadores.atraso_proyectado_dias > 5) alertas.push(`Al ritmo actual la obra termina ${indicadores.atraso_proyectado_dias} días tarde`)

  return NextResponse.json({
    obra: obra.data, fases: fases.data || [], tareas: T, hitos: H, compras: compras.data || [], nomina: nomina.data || [], personal: personal.data || [],
    entregas: E, proveedores: proveedores.data || [], indicadores,
    proximas_entregas: entregasPendientes.slice(0, 5), pagos_pendientes: pagosPorVencer.slice(0, 5),
    ultimos_gastos: R.filter((x: any) => num(x.monto) > 0).slice(0, 6),
    resumen: {
      avance: Number(avance.toFixed(1)), presupuesto, gastado: Number(gastado.toFixed(2)),
      disponible: Number((presupuesto - gastado).toFixed(2)),
      desglose: { bitacora: gastoRegistros, proveedores: gastoPagos, nomina: gastoNomina, compras: gastoCompras },
      cobrado, por_cobrar: porCobrar.reduce((t, h) => t + num(h.monto), 0), pendiente_total: H.filter((h) => h.estado !== 'cobrado').reduce((t, h) => t + num(h.monto), 0),
      dias_ruta_critica: critica.duracion_total_dias, tareas_criticas: critica.criticas,
      atrasadas: atrasadas.length, asistencias_registradas: (asistencia.data || []).length,
    },
    curva, alertas, esta_semana: estaSemana, por_cobrar: porCobrar,
  })
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  const b = await request.json()
  const s = (await clienteDe(auth))

  // Nómina del período, calculada con la asistencia real (mixta: jornal o relación de dependencia).
  if (b.accion === 'nomina') {
    const [{ data: personal }, { data: asis }] = await Promise.all([
      s.from('obra_personal').select('*').eq('obra_id', id),
      s.from('obra_asistencia').select('*').eq('obra_id', id).gte('fecha', b.desde).lte('fecha', b.hasta),
    ])
    const filas = (personal || []).map((p: any) => {
      const suyas = (asis || []).filter((a: any) => a.personal_id === p.id)
      const horas = suyas.reduce((t: number, a: any) => t + num(a.horas), 0)
      const dias = Number((horas / 8).toFixed(2))
      const extra = suyas.reduce((t: number, a: any) => t + Math.max(0, num(a.horas) - 8), 0)
      const jornal = num(p.costo_diario)
      const bruto = Number((dias * jornal + extra * (jornal / 8) * 1.5).toFixed(2))
      const dependencia = b.tipo_contrato?.[p.id] === 'relacion_dependencia'
      const iess = dependencia ? Number((bruto * 0.0945).toFixed(2)) : 0
      return { obra_id: id, personal_id: p.id, periodo_inicio: b.desde, periodo_fin: b.hasta,
        tipo_contrato: dependencia ? 'relacion_dependencia' : 'jornal', dias, horas_extra: extra, valor_jornal: jornal,
        bruto, aporte_iess: iess, descuentos: 0, neto: Number((bruto - iess).toFixed(2)), estado: 'borrador', nombre: p.nombre }
    }).filter((x: any) => x.dias > 0)
    if (b.guardar && filas.length) {
      const { error } = await s.from('obra_nomina').insert(filas.map(({ nombre, ...f }: any) => f))
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ nomina: filas, total_neto: Number(filas.reduce((t: number, f: any) => t + f.neto, 0).toFixed(2)) })
  }

  // Materiales y costos con la base de precios real (CAMICON): la IA solo elige rubros y cantidades; el precio sale de la base.
  if (b.accion === 'materiales') {
    const { data: rubros } = await s.from('catalogo_rubros').select('codigo,descripcion,unidad,costo_directo').limit(1200)
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1-mini', temperature: 0, response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `Traduces un pedido en lenguaje natural a rubros de construcción de una base de precios ecuatoriana (CAMICON).
Devuelve JSON {"items":[{"codigo","descripcion","unidad","cantidad","formula"}],"supuestos":["..."]}.
- Usa SOLO códigos que existan en la lista que te paso.
- "cantidad" es un número calculado con una fórmula explícita (por ejemplo: área × espesor). Escribe la fórmula en "formula".
- Si falta un dato para calcular (espesor, altura, etc.), NO lo inventes: ponlo en "supuestos" indicando qué asumiste y por qué.` },
          { role: 'user', content: `PEDIDO: ${String(b.pedido || '').slice(0, 500)}\n\nRUBROS (código | descripción | unidad | costo):\n${(rubros || []).slice(0, 700).map((r: any) => `${r.codigo} | ${r.descripcion} | ${r.unidad} | ${r.costo_directo}`).join('\n').slice(0, 30000)}` },
        ],
      }),
    })
    const datos = await res.json()
    if (!res.ok) return NextResponse.json({ error: datos.error?.message || 'OpenAI' }, { status: 500 })
    const r = JSON.parse(datos.choices[0].message.content)
    // Precio determinístico desde la base: la IA no pone precios.
    const items = (r.items || []).map((it: any) => {
      const rubro = (rubros || []).find((x: any) => x.codigo === it.codigo)
      const cantidad = Number(it.cantidad) || 0
      const costo = rubro ? Number((cantidad * num(rubro.costo_directo)).toFixed(2)) : 0
      return { ...it, encontrado: !!rubro, unidad: rubro?.unidad || it.unidad, costo_unitario: num(rubro?.costo_directo), costo }
    })
    await s.from('ia_uso').insert({ modulo: 'obras_materiales', modelo: 'gpt-4.1-mini', tokens_entrada: datos.usage?.prompt_tokens || 0, tokens_salida: datos.usage?.completion_tokens || 0,
      costo_usd: ((datos.usage?.prompt_tokens || 0) * 0.4 + (datos.usage?.completion_tokens || 0) * 1.6) / 1e6, agent_id: auth.agent.id })
    return NextResponse.json({ items, supuestos: r.supuestos || [], total: Number(items.reduce((t: number, i: any) => t + i.costo, 0).toFixed(2)), no_encontrados: items.filter((i: any) => !i.encontrado).length })
  }

  // Plan de acción de la semana, a partir de los datos reales de la obra.
  if (b.accion === 'plan_semanal') {
    const datos = await (await fetch(new URL(request.url).origin + `/api/obras/${id}/pro`, { headers: { authorization: request.headers.get('authorization') || '' } })).json()
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4.1-mini', temperature: 0.2,
        messages: [
          { role: 'system', content: `Eres el Gerente de Obra IA de ${EMPRESA.nombre} (Quito). Con los datos reales de la obra, escribe el PLAN DE LA SEMANA.
Formato markdown corto: ## Lo urgente (máx 3) · ## Tareas de la semana (con responsable y día) · ## Dinero (qué cobrar y qué pagar) · ## Riesgos.
No inventes datos ni montos: usa solo los que te paso. Si algo falta, dilo. Español de Ecuador, directo.` },
          { role: 'user', content: JSON.stringify({ obra: datos.obra?.nombre, resumen: datos.resumen, alertas: datos.alertas, esta_semana: datos.esta_semana, por_cobrar: datos.por_cobrar }).slice(0, 10000) },
        ],
      }),
    })
    const d2 = await res.json()
    if (!res.ok) return NextResponse.json({ error: d2.error?.message || 'OpenAI' }, { status: 500 })
    await s.from('ia_uso').insert({ modulo: 'obras_plan', modelo: 'gpt-4.1-mini', tokens_entrada: d2.usage?.prompt_tokens || 0, tokens_salida: d2.usage?.completion_tokens || 0,
      costo_usd: ((d2.usage?.prompt_tokens || 0) * 0.4 + (d2.usage?.completion_tokens || 0) * 1.6) / 1e6, agent_id: auth.agent.id })
    return NextResponse.json({ plan: d2.choices[0].message.content })
  }

  // Alta rápida de tarea o hito.
  if (b.accion === 'tarea' || b.accion === 'hito') {
    const tabla = b.accion === 'tarea' ? 'obra_tareas' : 'obra_hitos_pago'
    const { data, error } = await s.from(tabla).insert({ ...b.datos, obra_id: id }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ registro: data })
  }

  return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  await params
  const b = await request.json()
  const tabla = b.tipo === 'hito' ? 'obra_hitos_pago' : b.tipo === 'nomina' ? 'obra_nomina' : 'obra_tareas'
  // Doble verificación: marcar una nómina como pagada o un hito como cobrado solo lo hace un admin.
  if (['nomina', 'hito'].includes(b.tipo) && !auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador confirma pagos o cobros' }, { status: 403 })
  const { data, error } = await (await clienteDe(auth)).from(tabla).update(b.cambios).eq('id', b.id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ registro: data })
}
