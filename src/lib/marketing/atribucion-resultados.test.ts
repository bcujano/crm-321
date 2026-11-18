import { describe, expect, it } from 'vitest'
import { calcularAtribucion, type LeadAtr, type PiezaAtr } from './atribucion-resultados'
import { lecturasAtribucion } from '../lecturas-atribucion'

const hoy = new Date('2026-11-10T12:00:00Z').getTime()
const lead = (id: string, p: string | null, stage = 'nuevo', monto: number | null = null): LeadAtr => ({ id, pieza_codigo: p, pieza_via: p ? 'enlace' : null, stage, monto_cerrado: monto, created_at: '2026-11-05T00:00:00Z' })
const pieza = (codigo: string, marca = '321', estilo = 'plantas', fecha = '2026-11-01T00:00:00Z'): PiezaAtr => ({ id: codigo, codigo, tipo: 'reel', tema: `tema ${codigo}`, estilo, marca, fecha })

describe('calcularAtribucion', () => {
  const piezas = [pieza('R-AAAA'), pieza('R-BBBB', 'Byron Cujano', 'ia'), pieza('R-CCCC')]
  const leads = [lead('1', 'R-AAAA', 'cerrado_ganado', 4200), lead('2', 'R-AAAA', 'cotizado'), lead('3', 'R-BBBB', 'calificado'), lead('4', null), lead('5', 'R-ZZZZ'), lead('6', 'R-AAAA', 'cerrado_ganado', null)]
  const a = calcularAtribucion(leads, piezas, hoy)
  it('cuenta trazados y sin origen', () => { expect(a.leadsTotales).toBe(6); expect(a.leadsTrazados).toBe(5); expect(a.trazadosSinPieza).toBe(1) })
  it('suma dinero solo de ventas con monto y cuenta las que no lo tienen', () => {
    const f = a.porPieza.find((x) => x.clave === 'R-AAAA')!
    expect(f.leads).toBe(3); expect(f.ventas).toBe(2); expect(f.dolares).toBe(4200); expect(f.ventasSinMonto).toBe(1); expect(f.cotizados).toBe(3)
  })
  it('separa las marcas y deja fuera lo de piezas desconocidas', () => {
    expect(a.porMarca.map((g) => g.clave).sort()).toEqual(['321', 'Byron Cujano'])
    expect(a.porMarca.find((g) => g.clave === '321')!.leads).toBe(3)
  })
  it('piezas sin leads: solo las de más de 72 h', () => { expect(a.piezasSinLeads).toBe(1) })
  it('las lecturas no comparan estilos con menos de 10 leads', () => {
    const t = lecturasAtribucion(a).map((l) => l.titulo).join('|')
    expect(t).toContain('Aún no hay base para comparar estilos')
    expect(t).toContain('dejó $4.200')
  })
  it('sin leads trazados lo dice y no inventa', () => {
    const v = lecturasAtribucion(calcularAtribucion([lead('1', null)], [], hoy))
    expect(v).toHaveLength(1); expect(v[0].titulo).toContain('ningún lead')
  })
})
