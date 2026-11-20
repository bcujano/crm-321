// Búsqueda de comparables (A3, C5): un dato que el aviso no trae queda «sin dato», el mismo aviso en dos portales cuenta una vez,
// no se mezclan ventas con arriendos y el informe no dice «descartado» de lo que se conservó.
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/busqueda-web', () => ({ buscarWeb: vi.fn(async () => ({ texto: 'resultados', fuentes: [] })) }))
// La extracción pasa por la puerta única de IA (chatIA): se simula su respuesta.
vi.mock('@/lib/ia-chat', () => ({ chatIA: vi.fn() }))
import { chatIA } from '@/lib/ia-chat'
import { buscarComparables } from '@/lib/avaluo-comparables'

const extraccion = (comparables: unknown[]) => vi.mocked(chatIA).mockResolvedValue({
  texto: JSON.stringify({ comparables }), proveedor: 'openai', modelo: 'gpt-4.1-mini', costo: 0, entrada: 0, salida: 0,
})
const aviso = (extra: Record<string, unknown>) => ({ ubicacion: 'Cumbayá', metros: 100, precio: 100000, operacion: 'venta', fuente: 'Portal', url: 'https://a.test/1', ...extra })
afterEach(() => { vi.unstubAllGlobals() })

describe('comparables automáticos', () => {
  it('un aviso sin edad ni estado queda «sin dato», no «nuevo» ni «bueno»', async () => {
    extraccion([aviso({ edad: null, estado: null })])
    const r = await buscarComparables({ sector: 'Cumbayá', metros: 100, segunda_vuelta: false })
    expect(r.comparables[0].edad).toBeUndefined()
    expect(r.comparables[0].estado).toBeUndefined()
  })
  it('el mismo aviso publicado en dos portales cuenta una sola vez', async () => {
    extraccion([aviso({ url: 'https://portal-a.test/x' }), aviso({ url: 'https://portal-b.test/y', fuente: 'Otro portal' })])
    const r = await buscarComparables({ sector: 'Cumbayá', metros: 100, segunda_vuelta: false })
    expect(r.comparables).toHaveLength(1)
  })
  it('un aviso de arriendo no entra en una búsqueda de venta', async () => {
    extraccion([aviso({ operacion: 'arriendo', precio: 90000 }), aviso({ precio: 101000 })])
    const r = await buscarComparables({ sector: 'Cumbayá', metros: 100, operacion: 'venta', segunda_vuelta: false })
    expect(r.comparables).toHaveLength(1)
    expect(r.descartados.join(' ')).toMatch(/arriendo/)
  })
  it('si quitar los atípicos dejaría menos de 3, se conservan y NO se dice que se descartaron', async () => {
    extraccion([100000, 100500, 200000, 250000, 300000].map((precio, i) => aviso({ precio, ubicacion: `Sector ${i}`, url: `https://x.test/${i}` })))
    const r = await buscarComparables({ sector: 'Cumbayá', metros: 100, segunda_vuelta: false })
    expect(r.comparables).toHaveLength(5)
    expect(r.descartados.join(' ')).toMatch(/NO se apartaron/)
    expect(r.descartados.filter((d) => /se aparta \d+ %/.test(d) && !/NO se apartaron/.test(d))).toHaveLength(0)
  })
})
