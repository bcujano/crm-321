import { describe, it, expect } from 'vitest'
import { crearZip, crc32 } from './zip'
import { direccionPermitida } from './descarga-permitida'
import { extensionDe, nombreSeguro, mediosDePieza } from './descarga'

describe('descarga', () => {
  it('crc32 estándar', () => expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926))
  it('zip con firma y cantidad de archivos', () => {
    const z = crearZip([{ nombre: 'a.txt', datos: new Uint8Array([1, 2]) }, { nombre: 'b.txt', datos: new Uint8Array([3]) }])
    const v = new DataView(z.buffer)
    expect(v.getUint32(0, true)).toBe(0x04034b50)
    expect(v.getUint16(z.length - 22 + 10, true)).toBe(2)
  })
  it('solo direcciones del almacenamiento', () => {
    const env = { R2_PUBLIC_URL: 'https://pub.r2.dev', NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co' }
    expect(direccionPermitida('https://pub.r2.dev/a.mp4', env)).toBe(true)
    expect(direccionPermitida('https://evil.com/a.mp4', env)).toBe(false)
    expect(direccionPermitida('http://pub.r2.dev/a.mp4', env)).toBe(false)
    expect(direccionPermitida('https://u:p@pub.r2.dev/a', env)).toBe(false)
  })
  it('nombres y extensiones', () => {
    expect(nombreSeguro('Casa Ñandú — Quito!')).toBe('casa-nandu-quito')
    expect(extensionDe('https://x/a.JPEG?v=1')).toBe('jpg')
    expect(extensionDe('https://x/a', 'video/mp4')).toBe('mp4')
  })
  it('reel con portadas baja video y portadas', () => {
    const r = mediosDePieza({ media_urls: ['https://x/r.mp4'], generacion: { estudio: { portadas: [{ tipo: 'foto', url: 'https://x/p1.jpg' }] } } })
    expect(r).toHaveLength(2)
  })
})
