import { describe, expect, it } from 'vitest'
import { correoDemo, esCorreoDemo, esTelefonoDemo, telefonoDemo } from '../demo'

describe('datos de demo', () => {
  it('reconoce teléfonos ficticios con o sin formato', () => {
    expect(esTelefonoDemo('+999 0000 0001')).toBe(true)
    expect(esTelefonoDemo('99900000001')).toBe(true)
    expect(esTelefonoDemo('+593 99 123 4567')).toBe(false)
    expect(esTelefonoDemo('0999123456')).toBe(false) // celular ecuatoriano real: empieza con 0, no con 999
    expect(esTelefonoDemo('')).toBe(false)
  })
  it('genera teléfonos ficticios estables y válidos para la regla', () => {
    expect(telefonoDemo(1)).toBe('+999 0000 0001')
    expect(telefonoDemo(1)).toBe(telefonoDemo(1))
    expect(esTelefonoDemo(telefonoDemo(123456789))).toBe(true)
  })
  it('correos ficticios', () => {
    expect(correoDemo('María López')).toBe('maria.lopez@demo.invalid')
    expect(esCorreoDemo('X@Demo.Invalid')).toBe(true)
    expect(esCorreoDemo('byron@gmail.com')).toBe(false)
  })
})
