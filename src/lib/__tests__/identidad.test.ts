import { describe, expect, it } from 'vitest'
import { conPresentacion } from '@/lib/academy/identidad'

describe('presentación como asistente virtual automático (SPDP)', () => {
  it('en el primer mensaje la antepone si el modelo no la dijo', () => {
    const r = conPresentacion('¿En qué te ayudo?', true, 'iAcademy')
    expect(r).toMatch(/asistente virtual automático de iAcademy/)
    expect(r).toMatch(/hablar con una persona/)
    expect(r.endsWith('¿En qué te ayudo?')).toBe(true)
  })

  it('no la repite si el modelo ya se presentó así', () => {
    const t = 'Hola, soy el asistente virtual automático de iAcademy. ¿Te ayudo?'
    expect(conPresentacion(t, true, 'iAcademy')).toBe(t)
  })

  it('después del primer mensaje no agrega nada', () => {
    expect(conPresentacion('Claro, aquí va.', false, 'iAcademy')).toBe('Claro, aquí va.')
  })
})
