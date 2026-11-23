// Aviso del estudio local apagado (traído de montestechec, 2026-11).
import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/supabase', () => ({ getServiceClient: () => ({}) }))
vi.mock('@/lib/notificar', () => ({ notificar: vi.fn() }))
import { decidir, textoApagado } from '@/lib/agente/aviso-estudio'

// 15:00 UTC = 10:00 en Ecuador; 04:00 UTC = 23:00 en Ecuador.
const dia = new Date('2026-11-14T15:00:00Z')
const noche = new Date('2026-11-15T04:00:00Z')
const hace = (base: Date, min: number) => new Date(base.getTime() - min * 60000).toISOString()

describe('aviso de estudio local apagado', () => {
  it('sin señal nunca (no instalado): no avisa', () => { expect(decidir(null, {}, dia).accion).toBe('nada') })
  it('encendido: no avisa', () => {
    expect(decidir(hace(dia, 1), {}, dia).accion).toBe('nada')
    expect(decidir(hace(dia, 29), {}, dia).accion).toBe('nada')
  })
  it('30 min sin señal de día: avisa una sola vez por apagón', () => {
    const latido = hace(dia, 45)
    expect(decidir(latido, {}, dia)).toMatchObject({ accion: 'avisar_apagado', minutos: 45 })
    expect(decidir(latido, { avisado_latido: latido }, dia).accion).toBe('nada')
  })
  it('cerrado a propósito cuenta como apagado aunque la señal sea reciente', () => {
    expect(decidir(hace(dia, 2), {}, dia, true).accion).toBe('avisar_apagado')
  })
  it('un apagón nuevo después de otro ya avisado sí avisa', () => {
    expect(decidir(hace(dia, 40), { avisado_latido: hace(dia, 600) }, dia).accion).toBe('avisar_apagado')
  })
  it('de noche espera a las 7:00', () => { expect(decidir(hace(noche, 60), {}, noche).accion).toBe('esperar_dia') })
  it('vuelve después de un apagón avisado: avisa que volvió', () => {
    expect(decidir(hace(dia, 1), { avisado_latido: hace(dia, 120) }, dia).accion).toBe('avisar_volvio')
  })
  it('el texto dice cuánto lleva, la PC y qué revisar', () => {
    const t = textoApagado(hace(dia, 90), 90, 'PC-1')
    expect(t).toContain('90 min'); expect(t).toContain('PC-1'); expect(t).toContain('Revisa')
  })
})
