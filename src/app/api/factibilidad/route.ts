// Factibilidad de proyecto: calcular, guardar y listar.
//
// El cálculo entero vive en `lib/factibilidad.ts` y son fórmulas: **ninguna IA toca los números**.
// Aquí solo se juntan las tres fuentes que el sistema ya tiene —lo que la ordenanza deja construir,
// el precio de venta de la zona y el costo de construcción— y se guarda el resultado.
//
// Sin tabla nueva: va en `avaluos` con `tipo = 'factibilidad'`, como estaba previsto en el plan.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { getServiceClient } from '@/lib/supabase'
import { calcularFactibilidad, type EntradaFactibilidad } from '@/lib/factibilidad'
import { costoReferencial } from '@/lib/costo-construccion'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const s = getServiceClient()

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

  const e: EntradaFactibilidad = {
    area_terreno_m2: Number(b.area_terreno_m2) || 0,
    area_computable_m2: Number(b.area_computable_m2) || 0,
    factor_area_bruta: Number(b.factor_area_bruta) || 1.25,
    eficiencia_vendible_pct: Number(b.eficiencia_vendible_pct) || 75,
    precio_venta_m2: Number(b.precio_venta_m2) || 0,
    costo_construccion_m2: Number(b.costo_construccion_m2) || 0,
    costo_terreno: Number(b.costo_terreno) || 0,
    indirectos_pct: Number(b.indirectos_pct) || 18,
    comercializacion_pct: Number(b.comercializacion_pct) || 4,
    meses_obra: Math.max(1, Number(b.meses_obra) || 18),
    absorcion_unidades_mes: Number(b.absorcion_unidades_mes) || 2,
    area_unidad_m2: Math.max(1, Number(b.area_unidad_m2) || 70),
    meses_preventa: Number(b.meses_preventa) || 6,
    tasa_descuento_anual_pct: Number(b.tasa_descuento_anual_pct) || 12,
  }

  const r = calcularFactibilidad(e)
  if (r.faltan.length) return NextResponse.json({ faltan: r.faltan }, { status: 400 })

  const base = r.escenarios.find((x) => x.nombre === 'Base')!
  if (b.guardar) {
    const s = getServiceClient()
    await s.from('avaluos').insert({
      tipo: 'factibilidad', estado: 'emitido', metodos: ['factibilidad'],
      datos: { ...e, etiqueta: String(b.etiqueta || '').slice(0, 160), agente: auth.agent?.nombre || null },
      resultados: { escenarios: r.escenarios.map(({ flujo, ...x }) => x), lecturas: r.lecturas },
      valor_sugerido: base.utilidad,
      valor_min: r.escenarios[0].utilidad, valor_max: r.escenarios[2].utilidad,
    })
  }

  return NextResponse.json({ ...r, entrada: e })
}
