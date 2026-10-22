import { describe, expect, it } from 'vitest'
import { empresaDe, esDeOtraEmpresa } from '@/lib/empresa-sesion'
import type { AuthContext } from '@/lib/auth-helpers'

const sesion = (empresa_id?: string | null) => ({ agent: { empresa_id }, isAdmin: true }) as unknown as AuthContext

describe('aislamiento por empresa', () => {
  it('sin empresa en la sesión (migración sin aplicar) no bloquea nada', () => {
    expect(empresaDe(sesion(undefined))).toBeUndefined()
    expect(esDeOtraEmpresa(sesion(undefined), { empresa_id: 'x' })).toBe(false)
  })
  it('bloquea filas de otra empresa y deja pasar las propias', () => {
    expect(esDeOtraEmpresa(sesion('a'), { empresa_id: 'b' })).toBe(true)
    expect(esDeOtraEmpresa(sesion('a'), { empresa_id: 'a' })).toBe(false)
    expect(esDeOtraEmpresa(sesion('a'), null)).toBe(false)
  })
})
