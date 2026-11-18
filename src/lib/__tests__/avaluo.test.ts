// Motor de avalúos: cada error confirmado en la auditoría del 2026-11-02 tiene aquí su prueba.
// Regla del proyecto: un dato faltante nunca se convierte en 0 ni en un valor por defecto en silencio.
import { describe, expect, it } from 'vitest'
import { CONFIG_POR_DEFECTO, conciliar, homologar, metodoComparativo, metodoCosto, metodoRenta, verificar } from '@/lib/avaluo'

const sujeto = { metros_construccion: 100, metros_terreno: 100, edad: 10, estado: 3 as const }
const comp = { metros: 100, precio: 100000, edad: 10, estado: 3 as const, es_oferta: false }
const cfgComp = CONFIG_POR_DEFECTO.comparativo

describe('A1 · la conciliación no acepta pesos que no sean números', () => {
  const res = { comparativo: { aplicable: true, valor: 100000, amplitud: 0.1 }, costo: { aplicable: true, valor: 120000, amplitud: 0.08 }, renta: { aplicable: true, valor: 90000, amplitud: 0.1 } }
  it('con números da el promedio ponderado', () => {
    expect(conciliar(res, { comparativo: 40, costo: 30, renta: 30 })?.valor_sugerido).toBe(103000)
  })
  it('con pesos en texto falla en vez de dar $25,56', () => {
    expect(() => conciliar(res, { comparativo: '40', costo: '30', renta: '30' } as any)).toThrow(/peso/i)
  })
})

describe('A2 · el tope de factor debe ser número', () => {
  it('un tope en texto falla en vez de borrar el límite', () => {
    expect(() => homologar({ ...comp, metros: 200 }, sujeto, { ...cfgComp, alpha_area: 1, tope_factor: '0.3' as any })).toThrow(/tope/i)
  })
  it('con número el factor de área respeta el tope (2 con tope 0,3 → 1,3)', () => {
    expect(homologar({ ...comp, metros: 200 }, sujeto, { ...cfgComp, alpha_area: 1, tope_factor: 0.3 }).factores.area).toBe(1.3)
  })
})

describe('A3 · edad o estado sin dato no se vuelven 0 ni se descartan en silencio', () => {
  it('un comparable sin edad queda neutro y marcado «sin dato»', () => {
    const h: any = homologar({ ...comp, edad: undefined, estado: undefined }, sujeto, cfgComp)
    expect(h.factores.edad_estado).toBe(1)
    expect(h.sin_dato).toContain('edad')
    expect(Number.isFinite(h.precio_m2_homologado)).toBe(true)
  })
  it('una edad NaN se trata como sin dato, no como factor 0', () => {
    const h: any = homologar({ ...comp, edad: NaN }, sujeto, cfgComp)
    expect(h.factores.edad_estado).toBe(1)
    expect(h.precio_m2_homologado).toBeGreaterThan(0)
  })
  it('el control de calidad avisa cuántos comparables no traen edad', () => {
    const m: any = metodoComparativo(sujeto, [1, 2, 3].map(() => ({ ...comp, edad: undefined })), cfgComp)
    const v = verificar({ comparativo: m }, { valor_sugerido: m.valor, ponderacion: [] }, sujeto)
    expect(v.avisos.join(' ')).toMatch(/sin edad/i)
  })
})

describe('A5 · el costo exige sus datos', () => {
  const e = { vrn_m2: 0, precio_m2_terreno: 250 }
  it('sin valor de reposición y con construcción no se calcula', () => {
    const r: any = metodoCosto({ metros_construccion: 200, metros_terreno: 300, edad: 10, estado: 3 }, e, CONFIG_POR_DEFECTO.costo)
    expect(r.aplicable).toBe(false)
    expect(r.motivo).toMatch(/reposición/i)
  })
  it('sin precio del terreno y con terreno no se calcula', () => {
    const r: any = metodoCosto({ metros_construccion: 200, metros_terreno: 300, edad: 10, estado: 3 }, { vrn_m2: 800, precio_m2_terreno: 0 }, CONFIG_POR_DEFECTO.costo)
    expect(r.aplicable).toBe(false)
    expect(r.motivo).toMatch(/terreno/i)
  })
  it('sin superficie de terreno calcula solo la construcción pero lo advierte', () => {
    const r: any = metodoCosto({ metros_construccion: 100, metros_terreno: 0, edad: 10, estado: 3 }, { vrn_m2: 800, precio_m2_terreno: 0 }, CONFIG_POR_DEFECTO.costo)
    expect(r.aplicable).toBe(true)
    expect(r.advertencias.join(' ')).toMatch(/terreno/i)
  })
})

describe('A11 · la renta no acepta una tasa fuera de rango', () => {
  it('0,07 en vez de 7 no multiplica la renta por 100', () => {
    const r: any = metodoRenta({ renta_mensual: 800, tasa_capitalizacion_pct: 0.07 }, CONFIG_POR_DEFECTO.renta)
    expect(r.aplicable).toBe(false)
    expect(r.motivo).toMatch(/tasa/i)
  })
  it('7 % da la capitalización correcta', () => {
    const r: any = metodoRenta({ renta_mensual: 800, tasa_capitalizacion_pct: 7 }, CONFIG_POR_DEFECTO.renta)
    expect(r.valor).toBeCloseTo(111030.86, 1)
  })
})

describe('C4 · el coeficiente de variación usa la desviación muestral', () => {
  it('con 100, 110 y 150 $/m² vale 22,05 % (s = 26,46 sobre media 120)', () => {
    const m: any = metodoComparativo(sujeto, [100, 110, 150].map((p) => ({ ...comp, precio: p * 100 })), cfgComp)
    expect(m.coef_variacion).toBeCloseTo(22.05, 1)
  })
})

describe('C10 · propiedad horizontal sin alícuota', () => {
  it('no compara la unidad con el avalúo del edificio entero: pide la alícuota', () => {
    const costo = metodoCosto(sujeto, { vrn_m2: 800, precio_m2_terreno: 300 }, CONFIG_POR_DEFECTO.costo)
    const v = verificar({ costo }, { valor_sugerido: 90000, ponderacion: [] }, sujeto, { catastro: { regimen_propiedad_horizontal: true, avaluo_municipal: { total: 900000 } } })
    expect(v.avisos.join(' ')).not.toMatch(/POR DEBAJO/)
    expect(v.avisos.join(' ')).toMatch(/alícuota/i)
  })
})
