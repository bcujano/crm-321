import { describe, expect, it } from 'vitest'
import { firmarSubidaR2 } from './r2'

describe('firmarSubidaR2', () => {
  it('firma un PUT que vence y da la dirección pública', () => {
    Object.assign(process.env, { R2_ENDPOINT: 'https://cuenta.r2.cloudflarestorage.com', R2_BUCKET: 'archivos', R2_ACCESS_KEY_ID: 'AK', R2_SECRET_ACCESS_KEY: 'SK', R2_PUBLIC_URL: 'https://pub.ejemplo.dev' })
    const a = firmarSubidaR2('ai-generated-ads', 'estudio/archivos/1-charla nov.mp4', 600, Date.UTC(2026, 11, 5, 12, 0, 0))
    expect(a.url_subida).toMatch(/^https:\/\/cuenta\.r2\.cloudflarestorage\.com\/archivos\/ai-generated-ads\/estudio\/archivos\/1-charla%20nov\.mp4\?/)
    expect(a.url_subida).toContain('X-Amz-Expires=600')
    expect(a.url_subida).toContain('X-Amz-Date=20261205T120000Z')
    expect(a.url_subida).toMatch(/X-Amz-Signature=[0-9a-f]{64}$/)
    expect(a.url_publica).toBe('https://pub.ejemplo.dev/ai-generated-ads/estudio/archivos/1-charla%20nov.mp4')
    expect(firmarSubidaR2('ai-generated-ads', 'x.mp4', 600, Date.UTC(2026, 11, 5, 12, 0, 0)).url_subida).not.toBe(a.url_subida)
  })
})
