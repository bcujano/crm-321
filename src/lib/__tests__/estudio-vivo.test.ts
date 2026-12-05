import { describe, it, expect } from 'vitest'
import { estudioVivo } from '../marketing/estudio-vivo'

const ahora = new Date('2026-12-05T12:00:00Z').getTime()
describe('estudioVivo', () => {
  it('encendido con señal de hace 1 min', () => expect(estudioVivo('2026-12-05T11:59:00Z', {}, ahora)).toBe(true))
  it('apagado con señal de hace 2 min o más', () => expect(estudioVivo('2026-12-05T11:57:59Z', {}, ahora)).toBe(false))
  it('cerrado a propósito', () => expect(estudioVivo('2026-12-05T11:59:30Z', { estado: 'apagado' }, ahora)).toBe(false))
  it('sin señal', () => { expect(estudioVivo(null, null, ahora)).toBe(false); expect(estudioVivo('basura', null, ahora)).toBe(false) })
})
