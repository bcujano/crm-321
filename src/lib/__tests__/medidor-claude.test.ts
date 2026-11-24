import { describe, expect, it } from 'vitest'
import { calcularMedidor, inicioDelMes, tokensCorto, type Corrida } from '../medidor-claude'
import { lecturasMedidorClaude } from '../lecturas-medidor-claude'

const AHORA = new Date('2026-11-16T20:00:00Z')   // 15:00 en Ecuador
const hace = (h: number) => new Date(AHORA.getTime() - h * 3600_000).toISOString()
const c = (h: number, extra: Partial<Corrida> = {}): Corrida => ({
  at: hace(h), ejecutor: 'claude_max', ok: true, tipo: 'reel', pieza: `p${h}`, entrada: 1000, salida: 9000, cache_escritura: 0, cache_lectura: 90000,
  costo_usd: 2.5, turnos: 30, minutos: 25, ...extra,
})

describe('medidor de uso de Claude', () => {
  const corridas = [c(1), c(2, { tipo: 'carrusel' }), c(4, { ok: false, tipo_error: 'limite_5h' }), c(8), c(30), c(24 * 9)]
  const m = calcularMedidor({ corridas, ultimo_limite: { at: hace(4), error: 'Límite de 5 horas del plan de Claude alcanzado (se renueva a las 15:00)', tipo: 'limite_5h' } },
    { pausa_plan_hasta: new Date(AHORA.getTime() + 3600_000).toISOString() },
    [{ modelo: 'claude-haiku-4-5', tokens_entrada: 100, tokens_salida: 50, costo_usd: '0.40' }, { modelo: 'gpt-4.1-mini', costo_usd: 9 }], AHORA)

  it('suma las últimas 5 h, hoy y 7 días sin contar lo de hace 9 días', () => {
    expect(m.cinco_horas.corridas).toBe(3)
    expect(m.cinco_horas.tokens).toBe(300000)
    expect(m.cinco_horas.fallidas).toBe(1)
    expect(m.cinco_horas.reels).toBe(1)
    expect(m.cinco_horas.carruseles).toBe(1)
    expect(m.hoy.corridas).toBe(4)   // desde las 00:00 de Ecuador: 1, 2, 4 y 8 h atrás
    expect(m.siete_dias.corridas).toBe(5)
    expect(m.siete_dias.costo_usd).toBe(12.5)
    expect(m.por_dia).toHaveLength(7)
    expect(m.por_dia[6].corridas).toBe(4)
  })

  it('pausa, último límite y gasto con llave (solo modelos de Claude)', () => {
    expect(m.pausa).toEqual({ en_pausa: true, hasta: expect.any(String), hora: '16:00' })
    expect(m.ultimo_limite?.titulo).toBe('Límite de 5 horas del plan de Claude alcanzado')
    expect(m.ultimo_limite?.hora).toBe('11:00')
    expect(m.ultimo_limite?.corridas_5h_antes).toBe(2)   // en las 5 h antes del límite: la del límite (hace 4 h) y la de hace 8 h
    expect(m.api_mes).toMatchObject({ usd: 0.4, llamadas: 1, tokens: 150 })
  })

  it('una pausa vencida no cuenta', () => {
    const v = calcularMedidor({ corridas: [], pausa_hasta: hace(1) }, null, [], AHORA)
    expect(v.pausa.en_pausa).toBe(false)
    expect(v.hay_datos).toBe(false)
  })

  it('inicio del mes en hora de Ecuador y tokens cortos', () => {
    expect(inicioDelMes(new Date('2026-12-01T03:00:00Z')).toISOString()).toBe('2026-11-01T05:00:00.000Z')
    expect(tokensCorto(1_250_000)).toBe('1,3 M')
    expect(tokensCorto(45_300)).toBe('45 mil')
  })

  it('las lecturas salen solo con datos y sin porcentaje del tope', () => {
    const l = lecturasMedidorClaude(m, corridas.slice(0, 5))
    expect(l.map((x) => x.titulo)).toContain('El estudio está en pausa por el límite del plan hasta las 16:00')
    expect(l.map((x) => x.titulo)).toContain('Vas por 3 corrida(s) de Claude en las últimas 5 h')
    expect(l.some((x) => /%/.test(x.titulo + x.texto))).toBe(false)
    expect(lecturasMedidorClaude(calcularMedidor(null, null, [], AHORA), [])).toEqual([])
  })
})

describe('corridas reconstruidas de los eventos de las piezas', () => {
  const ev = (pieza_id: string, tipo: string, created_at: string, detalle: Record<string, unknown> = {}) => ({ pieza_id, tipo, created_at, detalle })
  it('arma corridas del estudio local con minutos, tipo y límites, y la pausa sale de «sigue a las»', async () => {
    const { corridasDeEventos, siguePausa, calcularMedidor } = await import('../medidor-claude')
    const cs = corridasDeEventos([
      ev('a', 'generando', '2026-11-16T20:00:00Z', { equipo: 'PC' }), ev('a', 'entregada', '2026-11-16T20:06:00Z', { minutos: 5.8 }),
      ev('b', 'generando', '2026-11-16T23:21:53Z', { equipo: 'PC' }), ev('b', 'error', '2026-11-16T23:22:14Z', { error: 'límite del plan del agente', pasa_a: 'la cola (sigue a las 20:02)', minutos: 0.3 }),
      ev('c', 'generando', '2026-11-16T21:00:00Z', {}), ev('c', 'entregada', '2026-11-16T21:10:00Z', {}),   // nube: no cuenta
    ], (id) => (id === 'a' ? 'carrusel' : 'reel'))
    expect(cs).toHaveLength(2)
    expect(cs[0]).toMatchObject({ pieza: 'a', ok: true, tipo: 'carrusel', minutos: 5.8, sin_tokens: true })
    expect(cs[1]).toMatchObject({ pieza: 'b', ok: false, tipo_error: 'limite_5h' })
    expect(siguePausa(cs[1])).toBe('2026-11-17T01:02:00.000Z')
    const m = calcularMedidor({}, {}, [], new Date('2026-11-17T00:00:00Z'), cs)
    expect(m.hoy.corridas).toBe(2)
    expect(m.hoy.con_tokens).toBe(0)
    expect(m.hoy.carruseles).toBe(1)
    expect(m.pausa.en_pausa).toBe(true)
    expect(m.ultimo_limite?.hora).toBe('18:22')
  })
})
