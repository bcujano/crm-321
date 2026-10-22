import { describe, expect, it } from 'vitest'
import { debeAvisar, resumirError } from '@/lib/errores'

describe('errores', () => {
  it('resume sin la query string y recorta el mensaje', () => {
    const r = resumirError(new Error('x'.repeat(500)), '/api/leads?token=secreto', 'GET')
    expect(r.ruta).toBe('/api/leads')
    expect(r.mensaje.length).toBe(300)
  })
  it('avisa una vez cada 10 minutos por el mismo error', () => {
    const r = resumirError(new Error('boom'), '/api/a', 'POST')
    expect(debeAvisar(r, 1_000)).toBe(true)
    expect(debeAvisar(r, 2_000)).toBe(false)
    expect(debeAvisar(r, 1_000 + 11 * 60_000)).toBe(true)
  })
})

import { claveDeAviso, cupoWhatsApp } from '@/lib/errores'

describe('aviso en el CRM', () => {
  it('máximo 5 WhatsApp por hora y luego solo campana', () => {
    const t = 10_000_000
    expect([1, 2, 3, 4, 5, 6].map(() => cupoWhatsApp(t))).toEqual([true, true, true, true, true, false])
    expect(cupoWhatsApp(t + 3600_001)).toBe(true)
  })
  it('la clave cambia por hora y por error, y no por segundo', () => {
    const r = resumirError(new Error('boom'), '/api/a', 'POST')
    const a = claveDeAviso(r, new Date('2026-10-22T10:05:00Z'))
    expect(claveDeAviso(r, new Date('2026-10-22T10:55:00Z'))).toBe(a)
    expect(claveDeAviso(r, new Date('2026-10-22T11:05:00Z'))).not.toBe(a)
    expect(claveDeAviso(resumirError(new Error('otro'), '/api/a', 'POST'), new Date('2026-10-22T10:05:00Z'))).not.toBe(a)
  })
})
