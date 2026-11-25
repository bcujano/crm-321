import { describe, expect, it } from 'vitest'
import { faltantes, horario, textoPaso } from '@/lib/filtro-24h'

const quito = (iso: string) => Date.parse(iso + '-05:00')
const hq = (t: number) => new Date(t - 5 * 3600e3).toISOString().slice(0, 16)

describe('horario del filtro de 24 h', () => {
  it('de día: +2 h, +8 h y ultimátum +20 h, todo antes de cerrar la ventana', () => {
    const h = horario(quito('2026-11-11T07:30'))
    expect(hq(h.p1)).toBe('2026-11-11T09:30')
    expect(hq(h.p2!)).toBe('2026-11-11T15:30')
    // +20 h = 03:30 de la madrugada: pasa a las 21:00 de la noche anterior
    expect(hq(h.u)).toBe('2026-11-11T21:00')
    expect(h.u).toBeLessThan(h.limite)
  })
  it('lead de la noche: nada sale de madrugada', () => {
    const h = horario(quito('2026-11-10T23:31'))
    expect(hq(h.p1)).toBe('2026-11-11T07:00')
    expect(hq(h.u)).toBe('2026-11-11T19:31')
    expect(h.cierre).toBeGreaterThanOrEqual(h.u + 3 * 3600e3)
  })
})

describe('textos', () => {
  const base = { id: 'x', nombre: 'MARÍA José', telefono: '0999999999', stage: 'nuevo', ultimo_inbound_at: null }
  it('pide solo lo que falta', () => {
    expect(faltantes({ ...base, ubicacion_proyecto: 'Puerto Quito', tiene_terreno: true })).toEqual(['con cuánto cuentas para arrancar', 'para cuándo lo quieres'])
    expect(textoPaso(1, { ...base, ubicacion_proyecto: 'Quito', tiene_terreno: true, presupuesto_estimado: 20000 })).toContain('me falta saber para cuándo lo quieres.')
  })
  it('ultimátum con la página que corresponde', () => {
    expect(textoPaso(3, { ...base, service_type: 'cargotectura' })).toContain('https://crm.321archlab.com/cargotectura')
    expect(textoPaso(3, { ...base, service_type: 'remodelacion' })).toContain('https://cotiza.321archlab.com')
    expect(textoPaso(3, base)).toMatch(/^Hola María, este es mi último mensaje/)
  })
})

describe('aportantes de terreno (2026-11-12)', () => {
  const ap = { id: 'x', nombre: 'Rosa', telefono: '0999999999', stage: 'nuevo', ultimo_inbound_at: null, familia: 'aporte_terreno' }
  it('no le pide dinero ni fecha: terreno y precio', () => {
    expect(faltantes({ ...ap, ubicacion_proyecto: 'Cumbayá', tiene_terreno: true, metros_cuadrados: 900 })).toEqual(['el precio que esperas por él'])
    expect(faltantes({ ...ap, ubicacion_proyecto: 'Cumbayá', tiene_terreno: true, metros_cuadrados: 900, servicio_detalle: 'aporte de terreno, pide $250.000' })).toEqual([])
  })
  it('el ultimátum no habla del 50 %', () => {
    const t = textoPaso(3, ap)
    expect(t).not.toContain('50 %')
    expect(t).toContain('200 m²')
  })
})
