// Avalúos, tramo 3 (parte 1): el castigo del valor de realización lleva su fuente, y el nombre del titular de una persona natural
// solo lo ve quien tiene permiso (Byron); las empresas que compran el sistema no lo reciben.
import { describe, expect, it } from 'vitest'
import { CONFIG_POR_DEFECTO, ErrorAvaluo, FUENTE_CASTIGO_INICIAL, valorRealizacion } from '@/lib/avaluo'
import { validarEntrada } from '@/lib/avaluo-validar'
import { fichaCatastral } from '@/lib/geoquito'

const base = (realizacion?: unknown) => ({
  sujeto: { metros_construccion: 100, metros_terreno: 100, edad: 5, estado: 3 },
  comparables: [1, 2, 3].map((i) => ({ metros: 100, precio: 100000 + i * 1000, edad: 5, estado: 3 })),
  costo: { vrn_m2: 800, precio_m2_terreno: 300 },
  config: realizacion === undefined ? {} : { realizacion },
})

describe('castigo del valor de realización con fuente', () => {
  it('el valor inicial es 5 % y trae su fuente', () => {
    expect(CONFIG_POR_DEFECTO.realizacion.castigo_pct).toBe(5)
    expect(CONFIG_POR_DEFECTO.realizacion.fuente.length).toBeGreaterThan(20)
    expect(FUENTE_CASTIGO_INICIAL).toBe(CONFIG_POR_DEFECTO.realizacion.fuente)
  })
  it('un castigo sin fuente es un error', () => {
    expect(() => valorRealizacion(100000, 8, '')).toThrow(ErrorAvaluo)
  })
  it('devuelve el porcentaje, el valor y la fuente para imprimirlos', () => {
    expect(valorRealizacion(100000, 5, 'Fuente X')).toEqual({ castigo_pct: 5, valor: 95000, fuente: 'Fuente X' })
  })
  it('castigo 0 = no se calcula y no pide fuente', () => {
    expect(valorRealizacion(100000, 0, '')).toBeNull()
  })
  it('cambiar el porcentaje sin cambiar la fuente es un error (la fuente inicial habla de 5 %)', () => {
    const r: any = validarEntrada(base({ castigo_pct: 12 }))
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/fuente/i)
  })
  it('cambiar el porcentaje con una fuente propia pasa', () => {
    const r: any = validarEntrada(base({ castigo_pct: 12, fuente: 'Plazo de venta de 321 y tasa activa del BCE, cálculo del 03-11-2026' }))
    expect(r.ok).toBe(true)
    expect(r.datos.config.realizacion.castigo_pct).toBe(12)
    expect(r.datos.config.realizacion.fuente).toMatch(/BCE/)
  })
  it('sin tocar nada usa 5 % con su fuente', () => {
    const r: any = validarEntrada(base())
    expect(r.datos.config.realizacion.castigo_pct).toBe(5)
  })
})

describe('titular del predio', () => {
  const persona = { clavcatastral: '123', denominacion: 'JUAN PEREZ', tippropietario: 'NATURAL', identificacion: '1700000000' }
  const empresa = { clavcatastral: '123', denominacion: 'CONSTRUCTORA X S.A.', tippropietario: 'JURIDICA', identificacion: '1790000000001' }
  it('por defecto el nombre de una persona natural NO sale', () => {
    const p: any = fichaCatastral(persona)?.propietario
    expect(p.nombre).toBeNull()
    expect(p.oculto).toBe(true)
    expect(p.identificacion).toBeNull()
  })
  it('con permiso el nombre sale, pero la cédula nunca', () => {
    const p: any = fichaCatastral(persona, { verTitularNatural: true })?.propietario
    expect(p.nombre).toBe('JUAN PEREZ')
    expect(p.identificacion).toBeNull()
  })
  it('una empresa sí se muestra con su RUC (es público)', () => {
    const p: any = fichaCatastral(empresa)?.propietario
    expect(p.nombre).toBe('CONSTRUCTORA X S.A.')
    expect(p.identificacion).toBe('1790000000001')
  })
})
