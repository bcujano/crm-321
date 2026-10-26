import { describe, expect, it } from 'vitest'
import { calificar, normalizarRespuestas, rucConForma } from '../pagina/calificacion'
import { descuentoInstalacion, instalacionConDescuento, precioLotes } from '../pagina/precios'
import { AJUSTES_BASE, ajustesDe, textosDe, TEXTOS_BASE } from '../pagina/base'

const c = AJUSTES_BASE.cortes
const d = AJUSTES_BASE.descuentos

describe('calificación de la página personal', () => {
  it('constructor: 3 obras al año pasa, 2 no', () => {
    expect(calificar('constructor', { obras_anio: 3 }, c).califica).toBe(true)
    expect(calificar('constructor', { obras_anio: 2 }, c).califica).toBe(false)
  })
  it('agente: 6 ventas pasa; con menos, pasa solo con MÁS de $24.000', () => {
    expect(calificar('agente', { ventas_anio: 6 }, c).califica).toBe(true)
    expect(calificar('agente', { ventas_anio: 2, ingresos_anio: 24000 }, c).califica).toBe(false)
    expect(calificar('agente', { ventas_anio: 2, ingresos_anio: 24001 }, c).califica).toBe(true)
  })
  it('empresario: desde 3 empleados; inversionista: desde $10.000', () => {
    expect(calificar('empresario', { empleados: 3 }, c).califica).toBe(true)
    expect(calificar('empresario', { empleados: 2 }, c).califica).toBe(false)
    expect(calificar('inversionista', { monto_inversion: 10000 }, c).califica).toBe(true)
    expect(calificar('inversionista', { monto_inversion: 9999 }, c).califica).toBe(false)
  })
  it('otro perfil nunca califica', () => expect(calificar('otro', { empleados: 99 }, c).califica).toBe(false))
  it('las respuestas se limpian: texto y negativos valen 0', () => {
    expect(normalizarRespuestas({ empleados: '12 personas', obras_anio: -4 })).toMatchObject({ empleados: 12, obras_anio: 0 })
  })
  it('RUC con forma: 13 dígitos terminados en 001', () => {
    expect(rucConForma('1793232459001')).toBe(true)
    expect(rucConForma('1793232459')).toBe(false)
  })
})

describe('precios de la página personal', () => {
  it('descuento de instalación: contrato + autoservicio, con tope', () => {
    expect(descuentoInstalacion('mensual', false, d)).toBe(0)
    expect(descuentoInstalacion('trienal', true, d)).toBe(45)
    expect(descuentoInstalacion('trienal', true, { ...d, trienal: 40 })).toBe(50)
    expect(instalacionConDescuento(2500, 'anual', true, d)).toBe(1875)
  })
  it('lista de lotes: $25 mínimo por 50 y $0,50 por lote adicional', () => {
    expect(precioLotes(10)).toBe(25)
    expect(precioLotes(50)).toBe(25)
    expect(precioLotes(120)).toBe(60)
  })
})

describe('textos y ajustes base', () => {
  it('lo vacío toma el texto base; lo escrito manda', () => {
    const t = textosDe({ titular: '  ', subtitulo: 'Otro' }, 'es')
    expect(t.titular).toBe(TEXTOS_BASE.es.titular)
    expect(t.subtitulo).toBe('Otro')
  })
  it('las demos arrancan cerradas y los cortes se completan', () => {
    const a = ajustesDe({ cortes: { constructor_obras: 5 } as never })
    expect(a.demos_abiertas).toBe(false)
    expect(a.cortes.constructor_obras).toBe(5)
    expect(a.cortes.agente_ventas).toBe(6)
  })
})

describe('montos escritos a mano', () => {
  it('$24.000 y 24,000 se leen como 24000', () => {
    expect(normalizarRespuestas({ ingresos_anio: '$24.000' }).ingresos_anio).toBe(24000)
    expect(normalizarRespuestas({ ingresos_anio: '24,000' }).ingresos_anio).toBe(24000)
    expect(normalizarRespuestas({ monto_inversion: 15000 }).monto_inversion).toBe(15000)
  })
})

describe('pase del visitante', async () => {
  const { crearPase, leerPase } = await import('../pagina/acceso')
  const id = '11111111-2222-3333-4444-555555555555'
  it('un pase recién creado se lee', () => expect(leerPase(crearPase(id))).toBe(id))
  it('un pase alterado o vencido no sirve', () => {
    const p = crearPase(id)
    expect(leerPase(p.replace(id, '11111111-2222-3333-4444-666666666666'))).toBeNull()
    expect(leerPase(crearPase(id, Date.now() - 31 * 86400000))).toBeNull()
    expect(leerPase('basura')).toBeNull()
  })
})
