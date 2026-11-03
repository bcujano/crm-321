// Validación de lo que llega a /api/avaluo (A1, A2, A3, A7, A11): la API no debe aceptar lo que el motor no puede interpretar.
import { describe, expect, it } from 'vitest'
import { aNumero, validarEntrada } from '@/lib/avaluo-validar'

const base = () => ({
  sujeto: { direccion: 'Calle 1', metros_construccion: '120', metros_terreno: '200', edad: '10', estado: 3 },
  config: {},
  comparables: [1, 2, 3].map((i) => ({ metros: '100', precio: String(100000 + i * 1000), edad: '10', estado: 3, fuente: 'Portal', url: `https://x.test/${i}`, fecha_observacion: '2026-11-01' })),
  costo: { vrn_m2: 800, precio_m2_terreno: 300 },
  renta: {},
})

describe('aNumero', () => {
  it.each([['40', 40], ['0,3', 0.3], ['0.3', 0.3], [' 12 ', 12], [7, 7]])('%s → %s', (v, n) => expect(aNumero(v)).toBe(n))
  it.each([[''], [null], [undefined], ['abc'], ['1.234,5'], [NaN], [Infinity]])('%s → null', (v) => expect(aNumero(v)).toBeNull())
})

describe('validarEntrada', () => {
  it('convierte a número los pesos y topes escritos como texto (A1, A2)', () => {
    const b: any = base()
    b.config = { comparativo: { peso: '40', tope_factor: '0,3' }, costo: { peso: '30' }, renta: { peso: '30' } }
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(true)
    expect(r.datos.config.comparativo.peso).toBe(40)
    expect(r.datos.config.comparativo.tope_factor).toBe(0.3)
  })

  it('una config parcial conserva los valores por defecto (A11)', () => {
    const b: any = base()
    b.config = { comparativo: { peso: 50 } }
    const r: any = validarEntrada(b)
    expect(r.datos.config.comparativo.alpha_area).toBe(0.1)
    expect(r.datos.config.comparativo.factor_negociacion).toBe(0.95)
    expect(r.datos.config.costo.vida_util).toBe(60)
  })

  it('rechaza un factor de negociación de 95 (A11)', () => {
    const b: any = base()
    b.config = { comparativo: { factor_negociacion: '95' } }
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/negociación/i)
  })

  it('rechaza una tasa de capitalización de 0,07 (A11)', () => {
    const b: any = base()
    b.renta = { renta_mensual: 800, tasa_capitalizacion_pct: '0.07' }
    b.config = { renta: { peso: 15 } }
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/tasa/i)
  })

  it('exige la edad del inmueble en vez de tomarla como 0 (A11)', () => {
    const b: any = base()
    b.sujeto.edad = ''
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/edad/i)
  })

  it('exige el estado de conservación en vez de tomarlo como «bueno» (A11)', () => {
    const b: any = base()
    b.sujeto.estado = ''
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/estado/i)
  })

  it('exige alguna superficie (A11)', () => {
    const b: any = base()
    b.sujeto.metros_construccion = ''; b.sujeto.metros_terreno = ''
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/superficie/i)
  })

  it('rechaza una alícuota escrita como fracción (A7)', () => {
    const b: any = base()
    b.costo = { vrn_m2: 800, precio_m2_terreno: 300, alicuota_pct: '0,1728' }
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/alícuota/i)
  })

  it('la edad y el estado de un comparable vacíos quedan «sin dato», no en 0 (A3)', () => {
    const b: any = base()
    b.comparables[0].edad = ''; b.comparables[0].estado = ''
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(true)
    expect(r.datos.comparables[0].edad).toBeUndefined()
    expect(r.datos.comparables[0].estado).toBeUndefined()
  })

  it('un comparable con precio o superficie inválidos es un error con su número de fila (A11)', () => {
    const b: any = base()
    b.comparables[1].precio = 'mucho'
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/comparable 2/i)
  })

  it('cada comparable exige su fecha de observación (B4)', () => {
    const b: any = base(); b.comparables[0].fecha_observacion = ''
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/comparable 1.*fecha/i)
  })
  it('la fecha de observación no puede ser futura (B4)', () => {
    const b: any = base(); b.comparables[1].fecha_observacion = '2999-01-01'
    expect((validarEntrada(b) as any).errores.join(' ')).toMatch(/futura/i)
  })
  it('cada comparable exige enlace o una fuente verificable; «Portal» solo no alcanza (B4)', () => {
    const b: any = base(); b.comparables[2].url = ''; b.comparables[2].fuente = 'Portal'
    const r: any = validarEntrada(b)
    expect(r.ok).toBe(false)
    expect(r.errores.join(' ')).toMatch(/comparable 3.*enlace|comparable 3.*fuente/i)
  })
  it('sin enlace pero con una fuente concreta pasa (B4)', () => {
    const b: any = base(); b.comparables[2].url = ''; b.comparables[2].fuente = 'Inmobiliaria Andes, Ana Rivera 0999 000 000'
    expect((validarEntrada(b) as any).ok).toBe(true)
  })
  it('un caso correcto pasa', () => {
    expect((validarEntrada(base() as any) as any).ok).toBe(true)
  })
})
