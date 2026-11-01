import { describe, expect, it } from 'vitest'
import { lecturasEstilos, type EstiloLeido } from '../lecturas-estilos'

const voz = { medidas: { pps: 2.5 } }
const e = (o: Partial<EstiloLeido>): EstiloLeido => ({ id: 'x', nombre: 'X', estado: 'aprobado', voz, recientes: null, ...o })

describe('lecturasEstilos', () => {
  it('avisa de los estilos sin voz analizada y de los que nacieron del mismo reel', () => {
    const r = lecturasEstilos([e({ id: 'a', nombre: 'A', voz: null }), e({ id: 'b', nombre: 'B', referencia_url: 'u' }), e({ id: 'c', nombre: 'C', referencia_url: 'u' })])
    expect(r.map((x) => x.titulo)).toEqual(['1 estilos no tienen su voz analizada', 'Hay estilos que nacieron del mismo reel'])
    expect(r[1].fuente).toBe('B y C')
  })
  it('compara el ritmo de los reels hechos contra el original y la fórmula de cierre', () => {
    const r = lecturasEstilos([e({ nombre: 'Lento', recientes: { n: 5, pps: 1.5, con_formula: 4 } }), e({ id: 'ok', nombre: 'Parejo', recientes: { n: 5, pps: 2.6, con_formula: 0 } })])
    expect(r.map((x) => x.titulo)).toEqual(['1 estilos hablan a otro ritmo que su original', '1 estilos siguen cerrando con la fórmula de la marca'])
    expect(r[0].fuente).toMatch(/Lento: 1.5 palabras por segundo en sus últimos 5 reels contra 2.5/)
  })
  it('sin datos suficientes no inventa nada', () => {
    expect(lecturasEstilos([e({ recientes: { n: 2, pps: 1, con_formula: 2 } }), e({ estado: 'retirado', voz: null })])).toEqual([])
  })
})
