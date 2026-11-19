import { describe, expect, it } from 'vitest'
import { proponer, REGLAS_POR_DEFECTO, vacia, type AnuncioLeido, type CuentaLeida, type Metricas } from '../lectura-anuncios-reglas'

const m = (gasto: number, conversaciones: number): Metricas => ({ ...vacia(), gasto, conversaciones })
const ad = (nombre: string, semana: Metricas, estado = 'ACTIVE', ayer = vacia()): AnuncioLeido =>
  ({ id: nombre, nombre, campana: 'C', estado, motivo_rechazo: null, ayer, semana, leads_7d: 0, calificados_7d: 0, videollamadas_7d: 0 })
const cuenta = (anuncios: AnuncioLeido[], saldo_pendiente = false): CuentaLeida =>
  ({ id: 'act_1', nombre: 'Cuenta', saldo_pendiente, error: null, ayer: anuncios.reduce((t, a) => ({ ...t, gasto: t.gasto + a.ayer.gasto }), vacia()), semana: vacia(), anuncios })

describe('lectura diaria de la pauta: propuestas por regla fija', () => {
  it('propone apagar un anuncio encendido que gastó $3 o más sin conversaciones; uno apagado no', () => {
    const p = proponer([cuenta([ad('A', m(3.2, 0)), ad('B', m(5, 0), 'PAUSED')])], REGLAS_POR_DEFECTO)
    expect(p.map((x) => x.anuncio)).toEqual(['A'])
    expect(p[0].tipo).toBe('apagar')
  })

  it('no compara costos con 1 o 2 conversaciones (caso real 19-nov: $3,56/4 frente a $0,39/1)', () => {
    expect(proponer([cuenta([ad('esperar', m(3.56, 4)), ad('obra', m(0.39, 1))])], REGLAS_POR_DEFECTO)).toEqual([])
  })

  it('con 3 o más conversaciones, más del doble del costo del mejor → apagar', () => {
    const p = proponer([cuenta([ad('caro', m(30, 3)), ad('barato', m(9, 3))])], REGLAS_POR_DEFECTO)
    expect(p).toHaveLength(1)
    expect(p[0].anuncio).toBe('caro')
  })

  it('alerta por saldo pendiente y por pasar el techo diario', () => {
    const p = proponer([cuenta([ad('A', m(1, 1), 'ACTIVE', m(7, 0))], true)], { ...REGLAS_POR_DEFECTO, techo_diario: 6 })
    expect(p.filter((x) => x.tipo === 'alerta')).toHaveLength(2)
  })

  it('un anuncio rechazado o con problemas va a revisar con el motivo de Meta', () => {
    const a = { ...ad('R', m(0, 0), 'WITH_ISSUES'), motivo_rechazo: 'La cuenta publicitaria no tiene acceso a la cuenta de Instagram' }
    const [p] = proponer([cuenta([a])], REGLAS_POR_DEFECTO)
    expect(p.tipo).toBe('revisar')
    expect(p.razon).toContain('Instagram')
  })
})
