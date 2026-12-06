import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({}) }))
import { costoDe, extraerJSON, prepararParaClaude } from '@/lib/ia-chat'
import { conFirmaIA, clavePersona } from '@/lib/aviso-ia'

// Las pruebas de la presentación fija corren con ella ENCENDIDA (AGENTE_PRESENTA_IA=1); por defecto está apagada (Byron, 6-dic).
let antes: string | undefined
beforeAll(() => { antes = process.env.AGENTE_PRESENTA_IA; process.env.AGENTE_PRESENTA_IA = '1' })
afterAll(() => { if (antes === undefined) delete process.env.AGENTE_PRESENTA_IA; else process.env.AGENTE_PRESENTA_IA = antes })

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
  it('mete la presentación en el saludo una sola vez y usa el teléfono como clave', () => {
    const t = conFirmaIA('Hola, ¿en qué zona sería?', '321')
    expect(t).toBe('¡Hola! Soy el asistente IA de 321. ¿en qué zona sería?')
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

  it('control fijo (Byron, 23-nov): formato bueno en el saludo; las formas secas nunca salen', async () => {
    const { normalizarPresentacionIA: n, instruccionPresentacionIA } = await import('@/lib/aviso-ia')
    const primera = { primera: true }, despues = { primera: false }
    // Sin presentación: se mete en el saludo.
    expect(n('¡Hola, Ana! Cuéntame, ¿en qué zona está tu terreno?', '321', primera)).toBe('¡Hola, Ana! Soy el asistente IA de 321. Cuéntame, ¿en qué zona está tu terreno?')
    expect(n('Buenas tardes, ¿tienes terreno propio?', '321', primera)).toBe('¡Buenas tardes! Soy el asistente IA de 321. ¿tienes terreno propio?')
    expect(n('¿Tienes terreno propio?', 'AiUDA', primera)).toBe('¡Hola! Soy el asistente IA de AiUDA. ¿Tienes terreno propio?')
    // Formas secas → la buena.
    for (const seca of ['Hola, soy una IA. ¿En qué te ayudo?', 'Hola, soy un bot. ¿En qué te ayudo?', 'Hola, soy el asistente con inteligencia artificial de 321. ¿En qué te ayudo?', 'Hola, soy el asistente de IA de 321. ¿En qué te ayudo?', 'Hola, soy un asistente virtual. ¿En qué te ayudo?']) {
      const r = n(seca, '321', primera)
      expect(r).toMatch(/Soy el asistente IA de 321/i)
      expect(r).not.toMatch(/soy una IA|soy un bot|inteligencia artificial|asistente virtual|asistente (?:de|con) IA/i)
    }
    // La firma vieja al final se quita y la presentación va en el saludo.
    expect(n('Hola, ¿en qué zona sería?\n\n— Asistente con inteligencia artificial de 321', '321', primera)).toBe('¡Hola! Soy el asistente IA de 321. ¿en qué zona sería?')
    // Una sola vez: si ya se presentó en la conversación, no se repite.
    expect(n('Soy el asistente IA de 321. ¿Ya tienes los papeles del terreno?', '321', despues)).toBe('¿Ya tienes los papeles del terreno?')
    expect(n('¡Hola! Soy el asistente IA de 321, cuéntame qué buscas. Soy el asistente IA de 321.', '321', primera)).toBe('¡Hola! Soy el asistente IA de 321, cuéntame qué buscas.')
    // Hablar de la IA como producto (AiUDA) no se toca.
    expect(n('Tu iAgente responde con IA las 24 horas.', 'AiUDA', despues)).toBe('Tu iAgente responde con IA las 24 horas.')
    // La instrucción pide la frase exacta y prohíbe las secas.
    expect(instruccionPresentacionIA('321')).toContain('«Soy el asistente IA de 321»')
  })
})

describe('presentación apagada (por defecto, Byron 6-dic)', () => {
  const apagada = { primera: true, activa: false }
  it('quita «Soy el asistente IA de {marca}» y deja el saludo y la conversación', async () => {
    const { normalizarPresentacionIA: n } = await import('@/lib/aviso-ia')
    expect(n('¡Hola! Soy el asistente IA de 321. Retomamos con tu hotel, ¿en qué zona sería?', '321', apagada)).toBe('¡Hola! Retomamos con tu hotel, ¿en qué zona sería?')
    expect(n('Hola, ¿en qué zona sería?', '321', apagada)).toBe('Hola, ¿en qué zona sería?')
  })
  it('una respuesta sincera a «¿eres un bot?» no se toca ni se reescribe', async () => {
    const { normalizarPresentacionIA: n } = await import('@/lib/aviso-ia')
    expect(n('Soy el asistente virtual de 321; si prefieres, te conecto con Byron.', '321', apagada)).toBe('Soy el asistente virtual de 321; si prefieres, te conecto con Byron.')
  })
  it('sin la variable encendida, tocaAvisoIA dice que no toca', async () => {
    delete process.env.AGENTE_PRESENTA_IA
    const { tocaAvisoIA } = await import('@/lib/aviso-ia')
    expect(await tocaAvisoIA('whatsapp_321', 'tel:123456789')).toBe(false)
    process.env.AGENTE_PRESENTA_IA = '1'
  })
})
