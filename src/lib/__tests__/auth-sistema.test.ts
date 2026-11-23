import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/auth-helpers', () => ({ verifyAuth: async () => null }))
import { autorizadoSistema, igualSeguro } from '@/lib/auth-sistema'

const pedir = (h: Record<string, string>) => new Request('https://x/api', { headers: h })

describe('autorizadoSistema (tiempo constante)', () => {
  afterEach(() => { delete process.env.CRON_SECRET; delete process.env.N8N_WEBHOOK_SECRET; delete process.env.N8N_WEBHOOK_SECRET_NUEVO })
  it('igualSeguro: vacíos nunca son iguales; largos distintos no lanzan', () => {
    expect(igualSeguro('', '')).toBe(false)
    expect(igualSeguro('abc', undefined)).toBe(false)
    expect(igualSeguro('abc', 'abcd')).toBe(false)
    expect(igualSeguro('abc', 'abc')).toBe(true)
  })
  it('CRON_SECRET por Bearer', async () => {
    process.env.CRON_SECRET = 'cron-secreto-largo'
    expect(await autorizadoSistema(pedir({ authorization: 'Bearer cron-secreto-largo' }))).toBe(true)
    expect(await autorizadoSistema(pedir({ authorization: 'Bearer cron-secreto-larg' }))).toBe(false)
  })
  it('sin CRON_SECRET configurado, un Bearer vacío no entra', async () => {
    expect(await autorizadoSistema(pedir({ authorization: 'Bearer ' }))).toBe(false)
  })
  it('x-webhook-secret con el secreto de n8n o el nuevo', async () => {
    process.env.N8N_WEBHOOK_SECRET = 'viejo-123456'; process.env.N8N_WEBHOOK_SECRET_NUEVO = 'nuevo-123456'
    expect(await autorizadoSistema(pedir({ 'x-webhook-secret': 'viejo-123456' }))).toBe(true)
    expect(await autorizadoSistema(pedir({ 'x-webhook-secret': 'nuevo-123456' }))).toBe(true)
    expect(await autorizadoSistema(pedir({ 'x-webhook-secret': 'otro' }))).toBe(false)
  })
})
