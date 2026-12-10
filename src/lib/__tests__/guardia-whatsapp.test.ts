import { describe, it, expect } from 'vitest'
import { conjuntosSinNumero, type Conjunto } from '../guardia-whatsapp'

const base: Conjunto = { id: '1', nombre: 'A', campana: 'c', activo: true, destino: 'WHATSAPP', numero: '+593963970078' }

describe('guardia del WhatsApp de anuncios', () => {
  it('deja pasar el conjunto con el número correcto, con o sin +', () => {
    expect(conjuntosSinNumero([base, { ...base, id: '2', numero: '593963970078' }], '593963970078')).toEqual([])
  })
  it('marca el conjunto sin número (el caso de aportantes)', () => {
    const r = conjuntosSinNumero([{ ...base, numero: null }], '593963970078')
    expect(r).toHaveLength(1)
    expect(r[0].motivo).toContain('falta el número')
  })
  it('marca un número distinto', () => {
    expect(conjuntosSinNumero([{ ...base, numero: '593985663057' }], '593963970078')[0].motivo).toContain('593985663057')
  })
  it('ignora lo apagado y lo que no abre WhatsApp', () => {
    expect(conjuntosSinNumero([{ ...base, numero: null, activo: false }, { ...base, numero: null, destino: 'WEBSITE' }], '593963970078')).toEqual([])
  })
})
