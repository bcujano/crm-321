// Factibilidad de proyecto: calcular, guardar y listar.
//
// El cálculo entero vive en `lib/factibilidad.ts` y son fórmulas: **ninguna IA toca los números**.
// Aquí solo se juntan las tres fuentes que el sistema ya tiene —lo que la ordenanza deja construir,
// el precio de venta de la zona y el costo de construcción— y se guarda el resultado.
//
// Sin tabla nueva: va en `avaluos` con `tipo = 'factibilidad'`, como estaba previsto en el plan.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { calcularFactibilidad, type EntradaFactibilidad } from '@/lib/factibilidad'
import { costoReferencial } from '@/lib/costo-construccion'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = await clienteDe(auth)

  const [{ data: guardadas }, { data: sectores }, costo] = await Promise.all([
    s.from('avaluos').select('id,datos,resultados,valor_sugerido,created_at')
      .eq('tipo', 'factibilidad').order('created_at', { ascending: false }).limit(30),
    // El precio de venta por zona del Index, para no obligar a escribirlo a mano.
    s.from('index_321').select('sector,precio_m2,periodo').eq('tipo', 'venta').order('periodo', { ascending: false }),
    // F2: el costo de construcción sale del presupuesto referencial de CAMICON con precios vigentes.
    costoReferencial().catch(() => null),
  ])

  // Una fila por sector, la más reciente.
  const precios: Record<string, number> = {}
  for (const x of sectores || []) if (!(x.sector in precios)) precios[x.sector] = Number(x.precio_m2)

  return NextResponse.json({
    estudios: guardadas || [], precios_zona: precios,
    costo_construccion: costo ? {
      costo_m2: costo.costo_m2, modelo: costo.modelo, periodo_precios: costo.periodo_precios, fuente: costo.fuente,
      emparejados: costo.emparejados, sin_par: costo.sin_par, rubros: costo.rubros.length, por_capitulo: costo.por_capitulo,
    } : null,
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))

  // Nada se completa en silencio: un campo vacío o que no es número se manda tal cual y el motor lo rechaza con un mensaje claro.
  const v = (x: unknown): number => (x === undefined || x === null || String(x).trim() === '' ? NaN : Number(String(x).replace(',', '.')))
  const op = (x: unknown): number | undefined => (x === undefined || x === null || String(x).trim() === '' ? undefined : Number(String(x).replace(',', '.')))
  const e: EntradaFactibilidad = {
    area_terreno_m2: v(b.area_terreno_m2), area_computable_m2: v(b.area_computable_m2), factor_area_bruta: v(b.factor_area_bruta), eficiencia_vendible_pct: v(b.eficiencia_vendible_pct),
    precio_venta_m2: v(b.precio_venta_m2), costo_construccion_m2: v(b.costo_construccion_m2), costo_terreno: v(b.costo_terreno), indirectos_pct: v(b.indirectos_pct),
    comercializacion_pct: v(b.comercializacion_pct), meses_obra: v(b.meses_obra), absorcion_unidades_mes: v(b.absorcion_unidades_mes), area_unidad_m2: v(b.area_unidad_m2),
    meses_preventa: v(b.meses_preventa), tasa_descuento_anual_pct: v(b.tasa_descuento_anual_pct),
    contingencia_pct: op(b.contingencia_pct), gastos_terreno_pct: op(b.gastos_terreno_pct), cobro_entrada_pct: op(b.cobro_entrada_pct), cobro_cuotas_pct: op(b.cobro_cuotas_pct),
    sobrecosto_pesimista_pct: op(b.sobrecosto_pesimista_pct), margen_objetivo_pct: op(b.margen_objetivo_pct), impuestos_utilidad_pct: op(b.impuestos_utilidad_pct),
  }

  const r = calcularFactibilidad(e)
  if (r.errores.length) return NextResponse.json({ faltan: r.errores, errores: r.errores }, { status: 400 })
  if (r.verificacion && !r.verificacion.ok) {
    console.error('[factibilidad] verificación interna falló', JSON.stringify(r.verificacion.pruebas.filter((x) => !x.ok)))
    return NextResponse.json({ errores: ['El cálculo no pasó su verificación interna, por seguridad no se muestra. Avisa al administrador con estos datos.'], verificacion: r.verificacion }, { status: 500 })
  }

  const base = r.escenarios.find((x) => x.nombre === 'Base')!
  if (b.guardar) {
    const s = await clienteDe(auth)
    await s.from('avaluos').insert({
      tipo: 'factibilidad', estado: 'emitido', metodos: ['factibilidad'],
      datos: { ...e, etiqueta: String(b.etiqueta || '').slice(0, 160), agente: auth.agent?.nombre || null },
      resultados: { escenarios: r.escenarios.map(({ flujo, ...x }) => x), lecturas: r.lecturas, extra: r.extra, supuestos: r.supuestos, advertencias: r.advertencias },
      valor_sugerido: base.utilidad,
      valor_min: r.escenarios[0].utilidad, valor_max: r.escenarios[2].utilidad,
    })
  }

  return NextResponse.json({ ...r, entrada: e })
}
