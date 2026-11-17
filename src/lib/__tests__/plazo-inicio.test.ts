import { describe, expect, it } from 'vitest'
import { inicioEstimado, mesesDePlazo, mesesHastaFecha, mesesHastaInicio, plazoTexto } from '@/lib/plazo-inicio'

const HOY = new Date('2026-11-10T15:00:00-05:00')

describe('plazo de inicio', () => {
  it('lee el plazo corto que anota el agente', () => {
    expect(mesesDePlazo('inmediato', HOY)).toBe(0)
    expect(mesesDePlazo('Ya', HOY)).toBe(0)
    expect(mesesDePlazo('3 meses', HOY)).toBe(3)
    expect(mesesDePlazo('dos meses', HOY)).toBe(2)
    expect(mesesDePlazo('1-3 meses', HOY)).toBe(3)
    expect(mesesDePlazo('3 a 6 meses', HOY)).toBe(6)
    expect(mesesDePlazo('menos de 3 meses', HOY)).toBe(2.5)
    expect(mesesDePlazo('6 meses o menos', HOY)).toBe(6)
    expect(mesesDePlazo('1 año', HOY)).toBe(12)
    expect(mesesDePlazo('enero', HOY)).toBe(2)
    expect(mesesDePlazo('Enero 2027', HOY)).toBe(2)
    expect(mesesDePlazo('marzo de 2028', HOY)).toBe(16)
    expect(mesesDePlazo('2027', HOY)).toBe(2)
    expect(mesesDePlazo('en 2 semanas', HOY)).toBe(0.5)
  })
  it('sin plazo claro no inventa', () => {
    for (const t of [null, '', 'no sabe', 'por definir', 'null', 'cuando tenga el dinero', 'pronto']) expect(mesesDePlazo(t as string, HOY)).toBeNull()
  })
  it('en conversación libre exige la forma completa', () => {
    expect(mesesHastaInicio(['quiero empezar en enero'], HOY)).toBe(2)
    expect(mesesHastaInicio(['para marzo del 2027'], HOY)).toBe(4)
    expect(mesesHastaInicio(['hace 2 meses compré el terreno'], HOY)).toBeNull()
    expect(mesesHastaInicio(['nací en enero'], HOY)).toBe(2)   // límite conocido de las reglas: por eso la ficha manda sobre el texto viejo
  })
  it('la fecha estimada se calcula el día que lo dijo y no se vuelve vieja', () => {
    const f = inicioEstimado('en 2 meses', HOY)
    expect(f).toBe('2027-01-10')
    expect(mesesHastaFecha(f, HOY)).toBe(2)
    expect(mesesHastaFecha(f, new Date('2026-12-10T12:00:00-05:00'))).toBe(1)
    expect(mesesHastaFecha(f, new Date('2027-03-01T12:00:00-05:00'))).toBe(0)
    expect(mesesHastaFecha(null, HOY)).toBeNull()
  })
  it('texto para la ficha', () => {
    expect(plazoTexto('2027-01-10', HOY)).toMatch(/^en ~2 meses \(ene/)
    expect(plazoTexto('2026-11-12', HOY)).toMatch(/^ya \(nov/)
    expect(plazoTexto(null, HOY)).toBeNull()
  })
})
