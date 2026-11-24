// TikTok por Zernio (2026-11-24): qué cuenta usa cada marca y cuándo un reel sale también en TikTok.
import { afterEach, describe, expect, it } from 'vitest'
import { elegirCuenta, usuarioTiktok, vaATiktok } from '@/lib/zernio'

afterEach(() => { delete process.env.ZERNIO_API_KEY })

describe('usuario de TikTok de la ficha', () => {
  it('sale del enlace, del @ o del nombre suelto', () => {
    expect(usuarioTiktok('https://www.tiktok.com/@Tres.Dos_Uno?lang=es')).toBe('tres.dos_uno')
    expect(usuarioTiktok('@ByronCujano')).toBe('byroncujano')
    expect(usuarioTiktok('aiuda')).toBe('aiuda')
    expect(usuarioTiktok('https://otra.com/x')).toBe('')
  })
})

describe('elegirCuenta', () => {
  const cuentas = [{ id: 'z1', usuario: 'tres.dos_uno' }, { id: 'z2', usuario: 'aiuda' }]
  it('la cuenta de Zernio que corresponde al TikTok de la marca', () => {
    expect(elegirCuenta(cuentas, 'https://www.tiktok.com/@aiuda')?.id).toBe('z2')
  })
  it('una marca cuyo TikTok no está conectado en Zernio no sale por otra cuenta', () => {
    expect(elegirCuenta(cuentas, '@otra')).toBeNull()
    expect(elegirCuenta(cuentas, '')).toBeNull()
  })
})

describe('vaATiktok', () => {
  it('solo reels, con la llave cargada y TikTok en la ficha', () => {
    expect(vaATiktok({ tipo: 'reel' }, '@aiuda')).toBe(false)   // sin llave
    process.env.ZERNIO_API_KEY = 'sk_prueba'
    expect(vaATiktok({ tipo: 'reel' }, '@aiuda')).toBe(true)
    expect(vaATiktok({ tipo: 'carrusel' }, '@aiuda')).toBe(false)
    expect(vaATiktok({ tipo: 'reel' }, '')).toBe(false)
    expect(vaATiktok({ tipo: 'reel', parametros: { sin_tiktok: true } }, '@aiuda')).toBe(false)
  })
})
