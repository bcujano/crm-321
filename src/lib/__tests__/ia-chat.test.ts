import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({}) }))
import { costoDe, extraerJSON, prepararParaClaude } from '@/lib/ia-chat'
import { conFirmaIA, clavePersona } from '@/lib/aviso-ia'

describe('prepararParaClaude', () => {
  it('saca los system, une turnos seguidos y empieza y termina con el usuario', () => {
    const p = prepararParaClaude('A', [{ role: 'system', content: 'B' }, { role: 'assistant', content: 'hola' }, { role: 'user', content: 'x' }, { role: 'user', content: 'y' }, { role: 'assistant', content: 'z' }])
    expect(p.system).toBe('A\n\nB')
    expect(p.messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'assistant', 'user'])
    expect(p.messages[2].content).toBe('x\n\ny')
  })
})

describe('extraerJSON', () => {
  it('acepta JSON envuelto en bloque de código y rechaza texto suelto', () => {
    expect(extraerJSON('```json\n{"a":1}\n```')).toBe('{"a":1}')
    expect(extraerJSON('Claro: {"a":2} listo')).toBe('{"a":2}')
    expect(extraerJSON('sin json')).toBeNull()
  })
})

describe('costo y aviso de IA', () => {
  it('cuenta el costo por millón de tokens', () => {
    expect(costoDe('claude-haiku-5-5', 10000, 1000)).toBeCloseTo(0.0015, 6)
    expect(costoDe('claude-sonnet-5-5', 10000, 1000)).toBeCloseTo(0.03, 6)
  })
  it('agrega la firma una sola vez y usa el teléfono como clave', () => {
    const t = conFirmaIA('Hola, ¿en qué zona sería?', '321')
    expect(t).toBe('Hola, ¿en qué zona sería?\n\n— Asistente con inteligencia artificial de 321')
    expect(conFirmaIA(t, '321')).toBe(t)
    expect(clavePersona({ telefono: '+593 99 972 7747' })).toBe('tel:999727747')
  })
})

describe('presentación como IA', () => {
  it('no pone la firma si el agente ya dijo que es una IA', async () => {
    const { DICE_IA, conFirmaIA: firma } = await import('@/lib/aviso-ia')
    expect(DICE_IA.test('Hola, soy el asistente de IA de 321.')).toBe(true)
    expect(DICE_IA.test('Trabajamos con inteligencia artificial')).toBe(true)
    expect(DICE_IA.test('Hola, ¿en qué ciudad sería tu proyecto?')).toBe(false)
    expect(DICE_IA.test('La idea es buena')).toBe(false)
    expect(firma('Soy el asistente IA de AiUDA.', 'AiUDA')).toBe('Soy el asistente IA de AiUDA.')
  })
})
