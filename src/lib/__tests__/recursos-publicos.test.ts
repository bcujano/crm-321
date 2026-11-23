import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/precios/servidor', () => ({ preciosCargotectura: async () => null }))
import { LISTA_PRESUPUESTO, casoRetorno, rentaPorZona } from '@/lib/recursos-publicos'

describe('recursos públicos', () => {
  it('RENTA: solo zonas con dato exacto por dormitorios, y el bruto es 30 noches × ocupación × tarifa', () => {
    const { zonas } = rentaPorZona()
    expect(zonas.length).toBeGreaterThan(5)
    const quito = zonas.find((z) => z.id === 'quito')!
    const uno = quito.porDorm.find((x) => x.dorm === 1)!
    expect(uno.brutoMes).toBeCloseTo(30 * (uno.medido.ocupacion / 100) * uno.medido.tarifa, 5)
    expect(uno.brutoMesCon).toBeGreaterThan(uno.brutoMes)
    for (const z of zonas) for (const x of z.porDorm) expect(x.medido.origen).not.toMatch(/más cercano/)
  })
  it('RETORNO: el caso de Olón sale del mismo motor que la calculadora, con y sin la gestión de 321', async () => {
    const c = await casoRetorno()
    expect(c?.ciudad.id).toBe('olon')
    expect(c!.casos.map((x) => x.producto)).toEqual(['m30-suite', 'm60-2x30'])
    for (const x of c!.casos) { expect(x.con321.renta!.roi).toBeGreaterThan(0); expect(x.con321.inversionConIva).toBe(x.solo.inversionConIva) }
  })
  it('PRESUPUESTO: la lista no promete cifras', () => {
    expect(LISTA_PRESUPUESTO.flatMap((b) => b.items).join(' ')).not.toMatch(/\$|\d+ ?(h|horas|días)\b/)
  })
})
