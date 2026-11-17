import { describe, expect, it } from 'vitest'
import { etapaDestino, grupoPrueba, INICIO_PRUEBA } from '@/lib/prueba-seguimiento'

describe('prueba con grupo de control', () => {
  it('los leads anteriores no entran', () => {
    expect(grupoPrueba('abc', '2026-11-10T00:00:00Z')).toBeNull()
    expect(grupoPrueba('abc', null)).toBeNull()
  })
  it('es estable y reparte cerca de 1 de cada 5 al control', () => {
    const ids = Array.from({ length: 2000 }, (_, i) => `${i.toString(16).padStart(8, '0')}-aaaa-4bbb-8ccc-${(i * 7919).toString(16).padStart(12, '0')}`)
    const g = ids.map((id) => grupoPrueba(id, INICIO_PRUEBA))
    expect(grupoPrueba(ids[3], INICIO_PRUEBA)).toBe(g[3])
    const control = g.filter((x) => x === 'control').length / ids.length
    expect(control).toBeGreaterThan(0.16)
    expect(control).toBeLessThan(0.24)
  })
  it('lee la etapa destino', () => {
    expect(etapaDestino('Cambió de contactado a videollamada')).toBe('videollamada')
    expect(etapaDestino('Cambió de nuevo a cerrado_perdido')).toBe('cerrado_perdido')
  })
})
