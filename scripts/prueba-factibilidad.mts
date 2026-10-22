// Pruebas del motor de factibilidad: un caso calculado a mano, invariantes y 3.000 casos al azar. Correr: npx tsx scripts/prueba-factibilidad.mts
import assert from 'node:assert/strict'
import { calcularFactibilidad, tir, van, type EntradaFactibilidad } from '../src/lib/factibilidad'

const base: EntradaFactibilidad = {
  area_terreno_m2: 500, area_computable_m2: 1000, factor_area_bruta: 1.25, eficiencia_vendible_pct: 80, precio_venta_m2: 1500, costo_construccion_m2: 600,
  costo_terreno: 100000, indirectos_pct: 10, comercializacion_pct: 4, meses_obra: 12, absorcion_unidades_mes: 2, area_unidad_m2: 50, meses_preventa: 6, tasa_descuento_anual_pct: 12,
  contingencia_pct: 0, gastos_terreno_pct: 0, cobro_entrada_pct: 100, cobro_cuotas_pct: 0, sobrecosto_pesimista_pct: 10, margen_objetivo_pct: 20, impuestos_utilidad_pct: 0,
}
// 1) Caso a mano: bruta 1250, vendible 1000 → 20 unidades de 50 m²; ingreso 20×50×1500 = 1.500.000; directo 750.000; indirectos 75.000; comisión 60.000; terreno 100.000
const r = calcularFactibilidad(base)
assert.equal(r.errores.length, 0)
const b = r.escenarios[1]
assert.equal(b.unidades, 20); assert.equal(b.ingreso_total, 1500000); assert.equal(b.costo_total, 985000); assert.equal(b.utilidad, 515000); assert.equal(b.margen_pct, 34.33)
assert.equal(b.rentabilidad_costo_pct, 52.28)
// 2) Equilibrio y terreno residual
assert.equal(r.extra!.precio_equilibrio_m2, Math.round((100000 + 750000 + 75000) / 0.96 / 1000 * 100) / 100)
const residual = r.extra!.terreno_residual
const r2 = calcularFactibilidad({ ...base, costo_terreno: residual })
assert.ok(Math.abs(r2.escenarios[1].margen_pct - 20) < 0.01, `con el terreno residual el margen debe ser 20 y fue ${r2.escenarios[1].margen_pct}`)
// 3) Terreno a precio de equilibrio de precio: margen ~0
const pe = calcularFactibilidad({ ...base, precio_venta_m2: r.extra!.precio_equilibrio_m2 })
assert.ok(Math.abs(pe.escenarios[1].utilidad) < 5, 'al precio de equilibrio la utilidad es cero')
// 4) VAN/TIR contra fórmulas conocidas
assert.ok(Math.abs(van([-1000, 1100], 10) - (-1000 + 1100 / Math.pow(1.1, 1 / 12))) < 1e-9)
assert.equal(tir([-1000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1100]), 10)
assert.equal(tir([100, 200]), null)
// 4b) los cobros no cambian la utilidad, sí el VAN y la exposición
const conCuotas = calcularFactibilidad({ ...base, cobro_entrada_pct: 30, cobro_cuotas_pct: 30 })
assert.equal(conCuotas.escenarios[1].utilidad, b.utilidad)
assert.ok(conCuotas.escenarios[1].van < b.van, 'cobrar más tarde baja el VAN')
// 5) Validación: nada se inventa
for (const malo of [{ meses_obra: 0 }, { meses_obra: 12.5 }, { absorcion_unidades_mes: NaN }, { precio_venta_m2: -5 }, { area_unidad_m2: 5000 }, { cobro_entrada_pct: 80, cobro_cuotas_pct: 40 }, { eficiencia_vendible_pct: 120 }]) {
  assert.ok(calcularFactibilidad({ ...base, ...malo }).errores.length > 0, 'debe rechazar ' + JSON.stringify(malo))
}
// 6) Impuestos
assert.equal(calcularFactibilidad({ ...base, impuestos_utilidad_pct: 25 }).escenarios[1].utilidad_despues_impuestos, 386250)
// 7) 3.000 casos al azar: nunca explota, siempre se verifica a sí mismo
let validos = 0, rechazados = 0
const rnd = (a: number, z: number) => a + Math.random() * (z - a)
for (let i = 0; i < 3000; i++) {
  const e: EntradaFactibilidad = { ...base, area_terreno_m2: rnd(100, 5000), area_computable_m2: rnd(200, 20000), factor_area_bruta: rnd(1, 1.6), eficiencia_vendible_pct: rnd(55, 90), precio_venta_m2: rnd(600, 3500), costo_construccion_m2: rnd(300, 1200),
    costo_terreno: rnd(0, 3e6), indirectos_pct: rnd(0, 30), comercializacion_pct: rnd(0, 8), meses_obra: Math.round(rnd(1, 48)), absorcion_unidades_mes: rnd(0.2, 8), area_unidad_m2: rnd(30, 200), meses_preventa: Math.round(rnd(0, 24)),
    tasa_descuento_anual_pct: rnd(0, 30), contingencia_pct: rnd(0, 15), gastos_terreno_pct: rnd(0, 6), cobro_entrada_pct: rnd(0, 60), cobro_cuotas_pct: rnd(0, 40), impuestos_utilidad_pct: rnd(0, 40) }
  const x = calcularFactibilidad(e)
  if (x.errores.length) { rechazados++; continue }
  validos++
  assert.ok(x.verificacion!.ok, 'verificación interna falló: ' + JSON.stringify(x.verificacion!.pruebas.filter((p) => !p.ok)) + JSON.stringify(e))
  const [p, ba, o] = x.escenarios
  assert.ok(p.utilidad <= ba.utilidad + 0.01 && ba.utilidad <= o.utilidad + 0.01)
  for (const s of x.escenarios) for (const k of [s.van, s.utilidad, s.exposicion_maxima, s.ingreso_total]) assert.ok(Number.isFinite(k))
  // el terreno residual cierra exacto
  const re = calcularFactibilidad({ ...e, costo_terreno: Math.max(0, x.extra!.terreno_residual) })
  if (x.extra!.terreno_residual > 0) assert.ok(Math.abs(re.escenarios[1].margen_pct - (e.margen_objetivo_pct ?? 20)) < 0.05)
}
console.log(`OK · caso a mano, residual, equilibrio, VAN/TIR, validación, impuestos y ${validos} casos aleatorios válidos (${rechazados} rechazados por entrada imposible)`)
