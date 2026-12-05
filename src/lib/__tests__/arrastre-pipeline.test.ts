import { describe, expect, it } from 'vitest'
import { seMovio, velocidadBorde, TOLERANCIA_TACTIL, UMBRAL_RATON } from '@/lib/arrastre-pipeline'

describe('arrastre del Pipeline: cálculos', () => {
  it('un toque quieto no cuenta como movimiento', () => {
    expect(seMovio(2, 2, UMBRAL_RATON)).toBe(false)
    expect(seMovio(6, 0, UMBRAL_RATON)).toBe(true)
    expect(seMovio(0, 12, TOLERANCIA_TACTIL)).toBe(true)
  })
  it('en el medio del tablero no se desplaza solo', () => {
    expect(velocidadBorde(500, 0, 1000)).toBe(0)
  })
  it('cerca del borde izquierdo retrocede y cerca del derecho avanza, más rápido cuanto más cerca', () => {
    expect(velocidadBorde(10, 0, 1000)).toBeLessThan(0)
    expect(velocidadBorde(990, 0, 1000)).toBeGreaterThan(0)
    expect(Math.abs(velocidadBorde(5, 0, 1000))).toBeGreaterThan(Math.abs(velocidadBorde(60, 0, 1000)))
  })
  it('fuera del tablero llega a la velocidad máxima, sin pasarse', () => {
    expect(velocidadBorde(-200, 0, 1000)).toBe(-18)
    expect(velocidadBorde(1300, 0, 1000)).toBe(18)
  })
  it('un tablero más angosto que las dos zonas no se desplaza (evita saltos)', () => {
    expect(velocidadBorde(50, 0, 100)).toBe(0)
  })
})
