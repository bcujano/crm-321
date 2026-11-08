// Casos reales PÚBLICOS de contraste (solo cifras de informes publicados por entidades públicas de Ecuador; sin datos de personas).
// Fuentes y qué prueba cada uno: docs/handoff/mercado-avaluos.md y docs/49-avaluos-publicos-de-contraste.md.
//  · CFN / Tinsa, terreno en Portoviejo (10-jul-2018): método comparativo con factores por comparable, valor de realización 5 %.
//  · CONAFIPS / Avaluac, terreno y casas en Cuenca (15-jul-2022): costo con Heidecke y valor de realización 15 %.
//  · CFN / Tinsa, galpones en Guayaquil (12-jun-2018): terreno y valor de realización 15 %.
// Prueban la ARITMÉTICA y la convención de cada método; no certifican el valor de mercado.
import { describe, expect, it } from 'vitest'
import { CONFIG_POR_DEFECTO, ESCALA_CASTIGO_PRACTICA, homologar, metodoComparativo, metodoCosto, valorRealizacion } from '@/lib/avaluo'

describe('caso público · CFN/Tinsa, terreno en Portoviejo (2018)', () => {
  // Terreno tasado: 278 m². Factores: ubicación, negociación (90 % y 85 %). Los demás factores del informe valen 1,00.
  const sujeto = { metros_construccion: 0, metros_terreno: 278, edad: 0, estado: 1 as const }
  const cfg = { ...CONFIG_POR_DEFECTO.comparativo, alpha_area: 0, tope_factor: 0.5, usar_mediana: false }
  const base = { edad: 0, estado: 1 as const, es_oferta: true }
  const comparables = [
    { ...base, metros: 162.69, precio: 55000, factor_ubicacion: 1 / 0.9, factor_negociacion: 0.9 },     // informe: 338,07 → 273,83
    { ...base, metros: 512, precio: 102446, factor_negociacion: 0.9 },                                    // 200,09 → 180,08
    { ...base, metros: 200, precio: 80000, factor_ubicacion: 1 / 0.9, factor_negociacion: 0.85 },        // 400,00 → 306,00
  ]
  it.each([[0, 273.83], [1, 180.08], [2, 306.0]])('el comparable %i homologa a %s $/m², como en el informe', (i, esperado) => {
    expect(homologar(comparables[i], sujeto, cfg).precio_m2_homologado).toBeCloseTo(esperado, 1)
  })
  it('el valor unitario promedio es 253,30 $/m² (promedio aritmético, no mediana)', () => {
    const r: any = metodoComparativo(sujeto, comparables, cfg)
    expect(r.precio_m2).toBeCloseTo(253.3, 1)
  })
  it('el informe redondea a 250 $/m² y concluye 278 m² × 250 = $69.500; su valor de realización con 5 % es $66.025', () => {
    expect(278 * 250).toBe(69500)
    expect(valorRealizacion(69500, 5, 'prueba')?.valor).toBe(66025)
  })
})

describe('caso público · CONAFIPS/Avaluac, terreno y casas en Cuenca (2022)', () => {
  const dep = { ...CONFIG_POR_DEFECTO.costo, metodo_depreciacion: 'ross_heidecke' as const }
  it('terreno útil 2.333,98 m² × $59,26 = $138.311,65 y terreno no urbanizable 1.909,03 m² × $22 = $41.998,66', () => {
    const a: any = metodoCosto({ metros_construccion: 0, metros_terreno: 2333.98, edad: 0, estado: 1 }, { vrn_m2: 0, precio_m2_terreno: 59.26 }, dep)
    const b: any = metodoCosto({ metros_construccion: 0, metros_terreno: 1909.03, edad: 0, estado: 1 }, { vrn_m2: 0, precio_m2_terreno: 22 }, dep)
    expect(a.valor_terreno).toBeCloseTo(138311.65, 1)
    expect(b.valor_terreno).toBeCloseTo(41998.66, 1)
  })
  it('casa de adobe (289 m², $290/m², más de 50 años, Heidecke 3,5, residual 28 %): $23.466,80 exactos', () => {
    const r: any = metodoCosto({ metros_construccion: 289, metros_terreno: 0, edad: 55, estado: 3.5 }, { vrn_m2: 290, precio_m2_terreno: 0 }, { ...dep, vida_util: 50, valor_residual_pct: 28 })
    expect(r.valor_construccion).toBeCloseTo(23466.8, 1)
  })
  it('casa mixta (214,60 m², $372/m², 23 de 60 años, Heidecke 2): el perito usa Fitto y Corvini ($58.675,93); Ross-Heidecke da un valor 3 % menor como máximo', () => {
    const r: any = metodoCosto({ metros_construccion: 214.6, metros_terreno: 0, edad: 23, estado: 2 }, { vrn_m2: 372, precio_m2_terreno: 0 }, { ...dep, vida_util: 60 })
    const perito = 58675.93
    expect(Math.abs(r.valor_construccion - perito) / perito).toBeLessThan(0.03)
    expect(r.valor_construccion).toBeLessThan(perito)          // Ross-Heidecke deprecia algo más que la tabla de Fitto y Corvini
  })
  it('valor comercial $262.453,05; con el 15 % de realización: $223.085,09', () => {
    expect(138311.65 + 41998.66 + 23466.8 + 58675.93).toBeCloseTo(262453.04, 1)
    expect(valorRealizacion(262453.05, 15, 'prueba')?.valor).toBe(223085.09)
  })
})

describe('caso público · CFN/Tinsa, galpones industriales en Guayaquil (2018)', () => {
  it('terreno 21.085,30 m² × $56 = $1.180.776,80', () => {
    const r: any = metodoCosto({ metros_construccion: 0, metros_terreno: 21085.3, edad: 0, estado: 1 }, { vrn_m2: 0, precio_m2_terreno: 56 }, CONFIG_POR_DEFECTO.costo)
    expect(r.valor_terreno).toBeCloseTo(1180776.8, 0)
  })
  it('valor comercial $1.250.510 con 15 % de realización → $1.062.934', () => {
    expect(Math.round(valorRealizacion(1250510, 15, 'prueba')!.valor)).toBe(1062934)   // 1.062.933,50 el informe lo redondea a 1.062.934
  })
})

describe('escala de práctica del castigo de realización, con fuente', () => {
  it('tiene dos anclas verificadas: 5 % (realización buena) y 15 % (regular)', () => {
    expect(ESCALA_CASTIGO_PRACTICA.map((e) => e.pct)).toEqual([5, 15])
    ESCALA_CASTIGO_PRACTICA.forEach((e) => { expect(e.fuente.length).toBeGreaterThan(40); expect(e.etiqueta.length).toBeGreaterThan(10) })
  })
  it('la fuente del 5 % cita a Tinsa y al perito; la del 15 % cita a Avaluac y a Tinsa', () => {
    expect(ESCALA_CASTIGO_PRACTICA[0].fuente).toMatch(/Tinsa/); expect(ESCALA_CASTIGO_PRACTICA[0].fuente).toMatch(/perito/)
    expect(ESCALA_CASTIGO_PRACTICA[1].fuente).toMatch(/Avaluac/); expect(ESCALA_CASTIGO_PRACTICA[1].fuente).toMatch(/Tinsa/)
  })
})

describe('el valor central por defecto es el promedio aritmético, como en los tres avalúos revisados', () => {
  it('usar_mediana es false por defecto', () => expect(CONFIG_POR_DEFECTO.comparativo.usar_mediana).toBe(false))
})
