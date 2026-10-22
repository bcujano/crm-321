import { describe, expect, it } from 'vitest'
import { componerNotas } from '../notas-lead'

const hoy = new Date('2026-10-23T15:00:00Z')

describe('ficha del lead: solo se agrega', () => {
  it('no toca lo ya escrito y agrega lo que falta', () => {
    const r = componerNotas({ nombre: 'Alejandro Villafuerte', servicio_detalle: 'Pérgola', ubicacion_proyecto: 'El Inga' }, 'Interés: Pérgola\nNota de Byron: llamar el jueves', hoy)
    expect(r).toBe('Interés: Pérgola\nNota de Byron: llamar el jueves\nUbicación: El Inga')
  })
  it('si un dato cambió, agrega la línea nueva y deja la anterior', () => {
    const r = componerNotas({ servicio_detalle: 'Pérgola', metros_cuadrados: 80 }, 'Interés: Pérgola\nTamaño: 60 m²', hoy)
    expect(r).toBe('Interés: Pérgola\nTamaño: 60 m²\nTamaño: 80 m² (actualizado 23/10)')
  })
  it('es idempotente', () => {
    const una = componerNotas({ nombre: 'Ana', servicio_detalle: 'Casa' }, null, hoy)
    expect(una).toBe('Interés: Casa')
    expect(componerNotas({ nombre: 'Ana', servicio_detalle: 'Casa' }, una, hoy)).toBe(una)
  })
})
