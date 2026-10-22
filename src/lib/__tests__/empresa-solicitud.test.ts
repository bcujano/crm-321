import { describe, expect, it } from 'vitest'
import { claveDe, EMPRESA_321, empresaDeSolicitud } from '@/lib/empresa-solicitud'

const CLAVE = 'a'.repeat(32)
const pedido = (url: string, cabeceras: Record<string, string> = {}) => new Request(url, { headers: cabeceras })

describe('empresaDeSolicitud', () => {
  it('sin clave es la empresa 321 y no consulta la base', async () => {
    let consultas = 0
    const id = await empresaDeSolicitud(pedido('https://x.com/api/a'), async () => { consultas++; return 'otra' })
    expect(id).toBe(EMPRESA_321)
    expect(consultas).toBe(0)
  })
  it('lee la clave de la cabecera o de ?e=', async () => {
    expect(claveDe(pedido('https://x.com/a', { 'x-empresa-clave': CLAVE.toUpperCase() }))).toBe(CLAVE)
    expect(claveDe(pedido(`https://x.com/a?e=${CLAVE}`))).toBe(CLAVE)
  })
  it('una clave mal formada se ignora (no abre nada)', () => {
    expect(claveDe(pedido("https://x.com/a?e=1' or '1'='1"))).toBeNull()
  })
  it('clave válida devuelve su empresa y se guarda 5 minutos', async () => {
    let consultas = 0
    const buscar = async () => { consultas++; return 'empresa-b' }
    const p = pedido(`https://x.com/a?e=${'b'.repeat(32)}`)
    expect(await empresaDeSolicitud(p, buscar)).toBe('empresa-b')
    expect(await empresaDeSolicitud(p, buscar)).toBe('empresa-b')
    expect(consultas).toBe(1)
  })
  it('clave inexistente devuelve null', async () => {
    expect(await empresaDeSolicitud(pedido(`https://x.com/a?e=${'c'.repeat(32)}`), async () => null)).toBeNull()
  })
})
