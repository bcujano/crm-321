// Avalúos, tramo 2: método y consistencia (A4, A6, A10, C6, C7, C8, C9) y GeoQuito (C10).
import { describe, expect, it } from 'vitest'
import { CONFIG_POR_DEFECTO, factorEdadMantenimiento, homologar, metodoComparativo, metodoCosto, metodoRenta, pesosEfectivos, verificar } from '@/lib/avaluo'
import { validarEntrada } from '@/lib/avaluo-validar'
import { fichaCatastral } from '@/lib/geoquito'

const sujeto = { metros_construccion: 100, metros_terreno: 100, edad: 10, estado: 3 as const }
const comp = { metros: 100, precio: 100000, edad: 10, estado: 3 as const, es_oferta: false }
const cfgComp = CONFIG_POR_DEFECTO.comparativo

describe('A4 · el factor de ubicación tiene UNA convención: cuánto mejor es el comparable que el inmueble', () => {
  it('sin diferencia no cambia el precio', () => expect(homologar(comp, sujeto, cfgComp).precio_m2_homologado).toBe(1000))
  it('comparable 10 % mejor ubicado (1,10) → su precio baja a 909,09 $/m²', () => {
    const h = homologar({ ...comp, factor_ubicacion: 1.1 }, sujeto, cfgComp)
    expect(h.precio_m2_homologado).toBeCloseTo(909.09, 1)
  })
  it('comparable peor ubicado (0,90) → su precio sube a 1.111,11 $/m²', () => {
    expect(homologar({ ...comp, factor_ubicacion: 0.9 }, sujeto, cfgComp).precio_m2_homologado).toBeCloseTo(1111.11, 1)
  })
  it('«otros factores» sigue la misma convención', () => {
    expect(homologar({ ...comp, factor_otros: 1.1 }, sujeto, cfgComp).precio_m2_homologado).toBeCloseTo(909.09, 1)
  })
})

describe('C6 · la homologación usa la vida útil y el residual configurados y sus factores se reproducen', () => {
  it('con otra vida útil cambia el factor de edad', () => {
    const s = { ...sujeto, edad: 20 }, c = { ...comp, edad: 0 }, cfg = { ...cfgComp, tope_factor: 0.5 }   // tope amplio: el de ±25 % recortaría ambos
    const a = homologar(c, s, cfg, { vida_util: 60, valor_residual_pct: 20 }).factores.edad_estado
    const b = homologar(c, s, cfg, { vida_util: 30, valor_residual_pct: 20 }).factores.edad_estado
    expect(a).not.toBe(b)
  })
  it('el producto de los factores impresos reproduce el $/m² homologado (±0,05 %)', () => {
    const h = homologar({ ...comp, metros: 130, edad: 3, factor_ubicacion: 1.07, es_oferta: true }, sujeto, cfgComp)
    const f = h.factores
    const rep = h.precio_m2 * f.negociacion * f.area * f.edad_estado * f.ubicacion * f.otros
    expect(Math.abs(rep - h.precio_m2_homologado) / h.precio_m2_homologado).toBeLessThan(0.0005)
  })
})

describe('A10 · con menos de 3 comparables se deriva a un perito', () => {
  const costo = { aplicable: true, valor: 150000, amplitud: 0.08, valor_terreno: 50000, valor_construccion: 100000 }
  it('avisa y baja la confianza como máximo a 40', () => {
    const v = verificar({ comparativo: { aplicable: false, motivo: 'hay 2' }, costo }, { valor_sugerido: 150000, ponderacion: [] }, sujeto)
    expect(v.avisos.join(' ')).toMatch(/perito calificado/i)
    expect(v.confianza).toBeLessThanOrEqual(40)
  })
})

describe('A6 · la unidad de superficie de los comparables', () => {
  const res = (tipos: (string | undefined)[]) => {
    const m: any = metodoComparativo(sujeto, tipos.map((t) => ({ ...comp, superficie_tipo: t as any })), cfgComp)
    return verificar({ comparativo: m }, { valor_sugerido: m.valor, ponderacion: [] }, sujeto).avisos.join(' ')
  }
  it('avisa si un comparable mide terreno y el inmueble se valora por construcción', () => expect(res(['terreno', 'construccion', 'construccion'])).toMatch(/mide terreno/i))
  it('avisa una sola vez si no se indicó la unidad y el inmueble tiene construcción y terreno', () => expect(res([undefined, undefined, undefined])).toMatch(/construcción o de terreno/i))
  it('no avisa si todos coinciden', () => expect(res(['construccion', 'construccion', 'construccion'])).not.toMatch(/mide terreno|construcción o de terreno/i))
})

describe('C7 · costo', () => {
  it('el piso del valor residual no se rompe por el mantenimiento', () => {
    const r = factorEdadMantenimiento(55, { ...CONFIG_POR_DEFECTO.costo, metodo_depreciacion: 'edad_mantenimiento' }, 3, 60)
    expect(r.factor).toBeGreaterThanOrEqual(0.2)
  })
  it('advierte que las obras exteriores entran sin depreciar', () => {
    const r: any = metodoCosto({ ...sujeto, edad: 15 }, { vrn_m2: 800, precio_m2_terreno: 300, obras_exteriores: [{ concepto: 'Cerramiento', valor: 5000 }] }, CONFIG_POR_DEFECTO.costo)
    expect(r.advertencias.join(' ')).toMatch(/sin depreciar/i)
  })
  it('rechaza un factor de terreno fuera de 0,5 a 1,5', () => {
    const r: any = validarEntrada({ sujeto: { metros_construccion: 100, metros_terreno: 100, edad: 5, estado: 3 }, comparables: [], costo: { vrn_m2: 800, precio_m2_terreno: 300, factores_terreno: { frente: 0.2 } }, config: {} })
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/factor de terreno/i)
  })
})

describe('C8 · residual', () => {
  const res = { comparativo: { aplicable: true, valor: 100000 }, residual: { aplicable: true, valor: 40000 } }
  it('el residual (solo suelo) no se pondera con métodos que valoran el inmueble completo', () => {
    const p = pesosEfectivos(res, sujeto, { comparativo: 55, costo: 30, renta: 15, residual: 10 })
    expect(p.pesos.residual).toBe(0)
    expect(p.avisos.join(' ')).toMatch(/solo el suelo/i)
  })
  it('un lote sin construcción sí lo usa', () => {
    const p = pesosEfectivos(res, { ...sujeto, metros_construccion: 0 }, { comparativo: 55, costo: 30, renta: 15, residual: 10 })
    expect(p.pesos.residual).toBe(10)
  })
  it('un residual en cero o negativo se avisa en vez de descartarse en silencio', () => {
    const v = verificar({ residual: { aplicable: true, valor: -5000 } }, { valor_sugerido: 100000, ponderacion: [] }, sujeto)
    expect(v.avisos.join(' ')).toMatch(/residual/i)
  })
})

describe('C9 · gastos de la renta', () => {
  it('gastos mensuales de 0 declarados significan 0 gastos (no el porcentaje por defecto)', () => {
    const r: any = metodoRenta({ renta_mensual: 1000, tasa_capitalizacion_pct: 7, gastos_mensuales: 0 }, CONFIG_POR_DEFECTO.renta)
    expect(r.gastos).toBe(0)
  })
  it('sin gastos declarados usa el porcentaje configurado', () => {
    const r: any = metodoRenta({ renta_mensual: 1000, tasa_capitalizacion_pct: 7 }, CONFIG_POR_DEFECTO.renta)
    expect(r.gastos).toBeCloseTo(1000 * 12 * 0.92 * 0.12, 1)
  })
  it('el validador deja los gastos vacíos como «no declarados»', () => {
    const r: any = validarEntrada({ sujeto: { metros_construccion: 100, metros_terreno: 100, edad: 5, estado: 3 }, comparables: [], renta: { renta_mensual: 800, tasa_capitalizacion_pct: 7, gastos_mensuales: '' }, config: {} })
    expect(r.datos.renta.gastos_mensuales).toBeUndefined()
  })
})

describe('C10 · ficha catastral: un dato que falta no es 0 ni un régimen inventado', () => {
  it('sin área de construcción queda null, no 0', () => expect(fichaCatastral({ clavcatastral: '123', arconstruccion: null })?.area_construccion_m2).toBeNull())
  it('sin el campo de régimen no se afirma propiedad horizontal', () => expect(fichaCatastral({ clavcatastral: '123' })?.regimen_propiedad_horizontal).toBeNull())
  it('UNI es unipropiedad', () => expect(fichaCatastral({ clavcatastral: '123', propiedad: 'UNI' })?.regimen_propiedad_horizontal).toBe(false))
  it('otro valor es propiedad horizontal', () => expect(fichaCatastral({ clavcatastral: '123', propiedad: 'PH' })?.regimen_propiedad_horizontal).toBe(true))
})
