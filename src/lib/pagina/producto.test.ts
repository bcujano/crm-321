import { describe, expect, it } from 'vitest'
import { codigoDeRuta, ganga, rutaProducto, vecinos } from './producto'
import type { Descuentos, ItemCatalogo } from './tipos'

const D: Descuentos = { autoservicio: 15, anual: 10, bienal: 20, trienal: 30, tope: 50 }
const item = (o: Partial<ItemCatalogo>): ItemCatalogo => ({
  id: o.codigo || 'x', codigo: 'X', tipo: 'modulo', categoria: 'crm', nombre_es: '', nombre_en: '', descripcion_es: '', descripcion_en: '',
  caracteristicas_es: [], caracteristicas_en: [], precio_setup: 0, precio_mensual: 0, usuarios_incluidos: 0, volumen: null, estado: 'listo',
  precio_unitario: null, precio_registrado: null, unidad_es: null, unidad_en: null, visible_pagina: true, activo: true, orden: 0, ...o,
})

describe('producto', () => {
  it('ida y vuelta de la dirección', () => {
    expect(rutaProducto('CRM_OPERATIVO')).toBe('crm-operativo')
    expect(codigoDeRuta('crm-operativo')).toBe('CRM_OPERATIVO')
    expect(codigoDeRuta('../etc')).toBe('ETC')
  })

  it('nivel: por día, contratos y lo que cuesta por separado', () => {
    const mods = [item({ codigo: 'CITAS', precio_setup: 800, precio_mensual: 40 }), item({ codigo: 'VIGIA', precio_setup: 900, precio_mensual: 50 })]
    const nivel = item({ codigo: 'N', tipo: 'paquete', precio_setup: 1500, precio_mensual: 300, incluye: ['CITAS', 'VIGIA', 'NO_EXISTE'] })
    const g = ganga(nivel, [nivel, ...mods], D)
    expect(g.mensualDia).toBe(10)
    expect(g.primerAnioDia).toBe(Math.round(((1500 + 3600) / 365) * 100) / 100)
    expect(g.contratos.map((c) => c.instalacion)).toEqual([1350, 1200, 1050])
    expect(g.separado?.instalacion).toBe(1700)
    expect(g.separado?.ahorroInstalacion).toBe(200)
    expect(g.separado?.modulos).toHaveLength(2)
  })

  it('si por separado sale más barato, no se muestra', () => {
    const mods = [item({ codigo: 'CITAS', precio_setup: 800 })]
    const nivel = item({ codigo: 'N', tipo: 'paquete', precio_setup: 3500, precio_mensual: 250, incluye: ['CITAS'] })
    expect(ganga(nivel, [nivel, ...mods], D).separado).toBeNull()
  })

  it('servicio sin mensualidad: sin contratos ni costo diario de mensualidad', () => {
    const g = ganga(item({ tipo: 'servicio', precio_setup: 2800 }), [], D)
    expect(g.mensualDia).toBeNull()
    expect(g.contratos).toEqual([])
    expect(g.primerAnioDia).toBe(7.67)
  })

  it('suelto: normal y registrado', () => {
    expect(ganga(item({ tipo: 'suelto', precio_unitario: 65, precio_registrado: 25 }), [], D).suelto).toEqual({ normal: 65, registrado: 25, promo: false })
  })

  it('suelto: la promoción tacha el normal y vale para todos', () => {
    expect(ganga(item({ tipo: 'suelto', precio_unitario: 9, precio_registrado: 9, precio_promo: 2.99 }), [], D).suelto).toEqual({ normal: 9, registrado: 2.99, promo: true })
  })

  it('vecinos dentro del mismo tipo', () => {
    const a = item({ codigo: 'A', tipo: 'paquete' }), b = item({ codigo: 'B', tipo: 'paquete' }), m = item({ codigo: 'M' })
    const v = vecinos(b, [a, m, b])
    expect(v.anterior?.codigo).toBe('A')
    expect(v.siguiente).toBeNull()
  })
})

describe('servicio por día', () => {
  it('reparte el pago único en los días que dura', () => {
    expect(ganga(item({ tipo: 'servicio', precio_setup: 1500, semanas: 13 }), [], D).servicioDia).toEqual({ dia: 16.48, semanas: 13 })
    expect(ganga(item({ tipo: 'servicio', precio_setup: 400, semanas: 1 }), [], D).servicioDia).toBeNull()
  })
})
