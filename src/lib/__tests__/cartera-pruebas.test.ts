import { describe, expect, it } from 'vitest'
import { palabraConTope, ranuraCartera, topeDelDia } from '@/lib/marketing/cartera'
import { elegirGanador, paramsPrueba } from '@/lib/marketing/reels-prueba'
import type { MetricasReel } from '@/lib/semaforo-viral'

const m = (x: Partial<MetricasReel>): MetricasReel => ({ media_id: '', cuenta: '', fecha: '', alcance: 1000, vistas: null, likes: null, comentarios: null, guardados: null, envios: null, tiempo_medio_s: null, salto_pct: null, ...x })

describe('cartera 70/20/10', () => {
  it('de cada 10 turnos: 7 rinden, 2 variaciones, 1 apuesta', () => {
    const r = Array.from({ length: 10 }, (_, k) => ranuraCartera(k + 30))
    expect(r.filter((x) => x === 'rinde')).toHaveLength(7)
    expect(r.filter((x) => x === 'variacion')).toHaveLength(2)
    expect(r.filter((x) => x === 'apuesta')).toHaveLength(1)
  })
  it('respeta la cartera de la ficha', () => {
    const r = Array.from({ length: 10 }, (_, k) => ranuraCartera(k, { variacion: 3, apuesta: 2 }))
    expect(r.filter((x) => x === 'apuesta')).toHaveLength(2)
    expect(r.filter((x) => x === 'variacion')).toHaveLength(3)
  })
  it('ninguna oferta pasa del 40 % del día', () => {
    expect(topeDelDia(11)).toBe(4)
    expect(palabraConTope(['KIT', 'SISTEMA'], { KIT: 3, SISTEMA: 4 }, 10)).toBe('KIT')
    expect(palabraConTope(['KIT', 'SISTEMA'], { KIT: 4, SISTEMA: 4 }, 10)).toBeNull()
    expect(palabraConTope(['CASA', 'SUITE', 'TERRENO'], {}, 11, 1)).toBe('SUITE')
  })
})

describe('reels de prueba', () => {
  it('gana menor salto, más tiempo y más envíos', () => {
    const g = elegirGanador([
      { id: 'a', m: m({ salto_pct: 40, tiempo_medio_s: 6, envios: 5 }) },
      { id: 'b', m: m({ salto_pct: 30, tiempo_medio_s: 8, envios: 9 }) },
    ])
    expect(g?.id).toBe('b')
  })
  it('sin señales comparables no hay ganador', () => {
    expect(elegirGanador([{ id: 'a', m: m({}) }, { id: 'b', m: m({}) }])).toBeNull()
    expect(elegirGanador([{ id: 'a', m: m({ salto_pct: 1 }) }])).toBeNull()
  })
  it('manda trial_params solo a piezas de prueba', () => {
    expect(paramsPrueba({ prueba_reel: { grupo: 'g', variante: 1 } })).toEqual({ trial_params: { graduation_strategy: 'SS_PERFORMANCE' } })
    expect(paramsPrueba({ prueba_reel: { grupo: 'g', variante: 1, sin_prueba: 'no elegible' } })).toEqual({})
    expect(paramsPrueba({})).toEqual({})
  })
})
