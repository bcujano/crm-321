import { beforeAll, describe, expect, it } from 'vitest'
import { cifrar, descifrar, esPlataforma, EMPRESA_PLATAFORMA_ID, hayAlguna } from './ia-llaves'

describe('llaves de IA por empresa', () => {
  beforeAll(() => { process.env.LLAVES_IA_SECRETO = 'secreto-de-prueba-con-mas-de-24-caracteres' })
  it('cifra y descifra sin perder nada, y no deja la llave a la vista', () => {
    const llave = 'sk-proj-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    const c = cifrar(llave)
    expect(c).not.toContain('ABCDEFGH')
    expect(descifrar(c)).toBe(llave)
  })
  it('dos cifrados de la misma llave son distintos (iv aleatorio)', () => { expect(cifrar('sk-x'.repeat(8))).not.toBe(cifrar('sk-x'.repeat(8))) })
  it('un valor alterado no se descifra', () => {
    const c = cifrar('sk-' + 'a'.repeat(30)).split('.')
    c[2] = Buffer.from('manipulado').toString('base64')
    expect(() => descifrar(c.join('.'))).toThrow()
  })
  it('solo 321 y las instalaciones propias usan las llaves del servidor', () => {
    expect(esPlataforma(null)).toBe(true)
    expect(esPlataforma(EMPRESA_PLATAFORMA_ID)).toBe(true)
    expect(esPlataforma('11111111-1111-1111-1111-111111111111')).toBe(false)
  })
  it('sin ninguna llave no hay IA', () => { expect(hayAlguna({})).toBe(false); expect(hayAlguna({ openai: 'sk-x' })).toBe(true) })
})
