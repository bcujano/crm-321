// Avalúos, tramo 5: tabla de Heidecke de 9 estados con sus fuentes (C1) y supuestos con su origen declarado (C3).
import { describe, expect, it } from 'vitest'
import { CONFIG_POR_DEFECTO, ESTADOS_VALIDOS, ErrorAvaluo, FUENTE_HEIDECKE, HEIDECKE, depreciacion, factorEdadMantenimiento, supuestosUsados } from '@/lib/avaluo'

describe('C1 · tabla de Heidecke: 9 estados, con los coeficientes publicados', () => {
  it('tiene los 9 estados y los coeficientes del IGAC, el tribunal de Paraná y la ordenanza de Daule', () => {
    const ordenada = Object.entries(HEIDECKE).map(([k, e]) => [Number(k), e.coef] as const).sort((x, y) => x[0] - y[0])
    expect(ordenada.map(([k]) => k)).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5])
    expect(ordenada.map(([, c]) => c)).toEqual([0, 0.00032, 0.0252, 0.0809, 0.181, 0.332, 0.526, 0.752, 1])
  })
  it('los estados válidos son exactamente los de la tabla', () => expect(ESTADOS_VALIDOS).toEqual([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]))
  it('cada estado trae su nombre', () => Object.values(HEIDECKE).forEach((e) => expect(e.etiqueta.length).toBeGreaterThan(3)))
  it('la fuente cita las tres referencias', () => {
    expect(FUENTE_HEIDECKE).toMatch(/IGAC/); expect(FUENTE_HEIDECKE).toMatch(/Paraná/); expect(FUENTE_HEIDECKE).toMatch(/Daule/)
  })
})

describe('depreciación Ross-Heidecke con la tabla de 9 estados', () => {
  const cfg = { ...CONFIG_POR_DEFECTO.costo, metodo_depreciacion: 'ross_heidecke' as const }
  it('nuevo y a estrenar no deprecia', () => expect(depreciacion(0, cfg, 1)).toBe(0))
  it('sin edad, el estado 3 (reparaciones simples) deprecia 18,10 %', () => expect(depreciacion(0, cfg, 3)).toBeCloseTo(0.181, 4))
  it('30 de 60 años en estado 3: α = 0,375 → 0,375 + 0,625 × 0,181 = 0,4881', () => expect(depreciacion(30, cfg, 3)).toBeCloseTo(0.4881, 4))
  it('un estado intermedio (2,5) existe y deprecia 8,09 %', () => expect(depreciacion(0, cfg, 2.5)).toBeCloseTo(0.0809, 4))
  it('el estado 5 (sin valor) llega al tope que deja el valor residual', () => expect(depreciacion(0, cfg, 5)).toBeCloseTo(0.8, 4))
  it('un estado que no está en la tabla es un error, no un 0 silencioso', () => {
    expect(() => depreciacion(10, cfg, 2.2 as never)).toThrow(ErrorAvaluo)
  })
  it('en edad-mantenimiento, sin mantenimiento declarado, se deduce de la tabla (1 − c) y no de números sueltos', () => {
    const r = factorEdadMantenimiento(0, { ...CONFIG_POR_DEFECTO.costo, metodo_depreciacion: 'edad_mantenimiento' }, 3)
    expect(r.f_mantenimiento).toBeCloseTo(0.82, 2)
  })
})

describe('C3 · supuestos de la herramienta con su origen', () => {
  const lista = (cfg = CONFIG_POR_DEFECTO, metodos = ['comparativo', 'costo']) => supuestosUsados(cfg, metodos)
  const fila = (nombre: RegExp, l = lista()) => l.find((s) => nombre.test(s.parametro))!
  it('la tabla de depreciación va con su fuente', () => {
    const f = fila(/depreciación/i)
    expect(f.origen).toBe('Con fuente'); expect(f.fuente).toMatch(/Heidecke/)
  })
  it('la vida útil de 60 años cita la ordenanza de Daule', () => {
    const f = fila(/vida útil/i)
    expect(f.origen).toBe('Con fuente'); expect(f.fuente).toMatch(/Daule/)
  })
  it('lo que no tiene fuente se declara «supuesto de la herramienta»', () => {
    for (const n of [/negociación/i, /elasticidad/i, /tope/i, /residual/i]) expect(fila(n).origen).toBe('Supuesto de la herramienta')
  })
  it('un valor que cambió quien emite se declara como suyo', () => {
    const cfg = { ...CONFIG_POR_DEFECTO, costo: { ...CONFIG_POR_DEFECTO.costo, vida_util: 80 } }
    expect(fila(/vida útil/i, lista(cfg)).origen).toBe('Fijado por quien emite')
  })
  it('solo lista los métodos que se aplicaron', () => {
    expect(lista(CONFIG_POR_DEFECTO, ['costo']).some((s) => /vacancia/i.test(s.parametro))).toBe(false)
    expect(lista(CONFIG_POR_DEFECTO, ['costo', 'renta']).some((s) => /vacancia/i.test(s.parametro))).toBe(true)
  })
  it('declara que el rango y la confianza son criterios de la herramienta, no estadística', () => {
    const t = lista().map((s) => `${s.parametro} ${s.valor}`).join(' ')
    expect(t).toMatch(/Rango/i); expect(t).toMatch(/confianza/i)
  })
})
