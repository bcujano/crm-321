// Estimación de valor de la página personal: un dato que falta no se rellena (edad 0, estado «bueno») y el PDF lleva el marco de OVR.
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/avaluo-comparables', () => ({
  buscarComparables: vi.fn(async () => ({
    comparables: [1, 2, 3].map((i) => ({ fuente: 'Portal', url: `https://x.test/${i}`, ubicacion: 'Cumbayá', descripcion: '', metros: 100, precio: 120000 + i * 2000, edad: undefined, estado: undefined, es_oferta: true, factor_ubicacion: 1, factor_otros: 1, fecha_observacion: '2026-11-03' })),
    fuentes: [], descartados: [], segunda_vuelta: false, resumen: '', aviso: null,
  })),
}))
import { generarEntregable } from '@/lib/pagina/pedidos-servidor'
import { PRODUCTOS } from '@/lib/pagina/pedidos'

const pedido = (extra: Record<string, unknown> = {}) => ({ sector: 'Cumbayá', tipologia: 'departamento', metros: 100, edad: 8, estado: '3', ...extra })

describe('ESTIMACION_VALOR', () => {
  it('el formulario pide antigüedad y estado, sin valores precargados', () => {
    const campos = PRODUCTOS.ESTIMACION_VALOR.campos
    for (const id of ['edad', 'estado']) {
      const c: any = campos.find((x: any) => x.id === id)
      expect(c.requerido).toBe(true)
      expect(c.defecto).toBeUndefined()
    }
  })
  it('sin antigüedad no se genera (no se toma como 0)', async () => {
    await expect(generarEntregable('ESTIMACION_VALOR', pedido({ edad: '' }), { nombre: 'Cliente' })).rejects.toThrow(/antigüedad/)
  })
  it('sin estado no se genera (no se toma como «bueno»)', async () => {
    await expect(generarEntregable('ESTIMACION_VALOR', pedido({ estado: '' }), { nombre: 'Cliente' })).rejects.toThrow(/estado/)
  })
  it('con los datos entrega un PDF', async () => {
    const r = await generarEntregable('ESTIMACION_VALOR', pedido(), { nombre: 'Cliente' })
    expect(r.ext).toBe('pdf')
    expect(r.buffer.subarray(0, 4).toString()).toBe('%PDF')
  })
})
