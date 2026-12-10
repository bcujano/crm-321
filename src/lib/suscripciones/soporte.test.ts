import { describe, expect, it } from 'vitest'
import { empresaActiva, EMPRESA_PLATAFORMA, esSuperadminDePlataforma } from './soporte'

const pet = (h: Record<string, string>) => new Request('https://x.test/api/leads', { headers: h })
const AJENA = '11111111-2222-3333-4444-555555555555'

describe('soporte de plataforma', () => {
  it('solo el superadmin de la plataforma', () => {
    expect(esSuperadminDePlataforma({ role: 'superadmin', empresa_id: EMPRESA_PLATAFORMA })).toBe(true)
    expect(esSuperadminDePlataforma({ role: 'superadmin', empresa_id: null })).toBe(true)
    expect(esSuperadminDePlataforma({ role: 'superadmin', empresa_id: AJENA })).toBe(false)
    expect(esSuperadminDePlataforma({ role: 'admin', empresa_id: EMPRESA_PLATAFORMA })).toBe(false)
  })
  it('un administrador de cliente no puede entrar a otra empresa con la cabecera', async () => {
    expect(await empresaActiva(pet({ 'x-empresa-activa': EMPRESA_PLATAFORMA }), { role: 'admin', empresa_id: AJENA })).toBeNull()
  })
  it('una cabecera mal formada se ignora', async () => {
    expect(await empresaActiva(pet({ 'x-empresa-activa': 'no-es-uuid' }), { role: 'superadmin', empresa_id: EMPRESA_PLATAFORMA })).toBeNull()
    expect(await empresaActiva(pet({}), { role: 'superadmin', empresa_id: EMPRESA_PLATAFORMA })).toBeNull()
  })
})
