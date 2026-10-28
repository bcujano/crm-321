import { describe, expect, it } from 'vitest'
import { conversiones, leerAgente, limpiarEventos } from './medicion'
import { resumirMedicion, type SesionFila } from './resumen-medicion'

const ses = (o: Partial<SesionFila>): SesionFila => ({
  id: Math.random().toString(36), anonimo: 'a1', visitante_id: null, visita_n: 1, inicio: '2026-10-28T15:00:00Z', ultimo: '2026-10-28T15:01:00Z', segundos: 30,
  pagina: '', red: 'instagram', utm: {}, referer: null, pais: 'EC', region: 'P', ciudad: 'Quito', dispositivo: 'celular', navegador: 'Instagram', sistema: 'iOS',
  idioma: 'es', profundidad: 40, secciones: [], eventos: [], convirtio: [], ...o,
})

describe('medición', () => {
  it('lee el dispositivo y el navegador', () => {
    expect(leerAgente('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Instagram 300')).toEqual({ dispositivo: 'celular', navegador: 'Instagram', sistema: 'iOS' })
    expect(leerAgente('Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/120 Safari/537').dispositivo).toBe('escritorio')
    expect(leerAgente('Mozilla/5.0 (iPad; CPU OS 17) Safari/604').dispositivo).toBe('tablet')
  })

  it('limpia eventos y saca conversiones', () => {
    const ev = limpiarEventos([{ s: 3, e: 'clic_whatsapp', d: 'x' }, { s: 1, e: 'hackeo' }, { s: -5, e: 'registro' }])
    expect(ev).toEqual([{ s: 3, e: 'clic_whatsapp', d: 'x' }, { s: 0, e: 'registro', d: undefined }])
    expect(conversiones(ev).sort()).toEqual(['registro', 'whatsapp'])
  })

  it('arma el embudo, las personas y el dinero', () => {
    const r = resumirMedicion([
      ses({ anonimo: 'a1', secciones: ['viaje', 'sistema'] }),
      ses({ anonimo: 'a1', visitante_id: 'v1', pagina: 'crm-operativo', convirtio: ['whatsapp', 'registro'], pagina_visitantes: { nombre: 'Ana', telefono: '593', califica: true } }),
      ses({ anonimo: 'b2', red: 'tiktok', segundos: 3, secciones: ['viaje'] }),
    ], [{ monto: 25, estado: 'entregado', created_at: '2026-10-28', visitante_id: 'v1', codigo: 'INFORME_LOTE' }, { monto: 50, estado: 'creado', created_at: '2026-10-28', visitante_id: 'v1', codigo: 'X' }])
    expect(r.visitas).toBe(3)
    expect(r.embudo.map((x) => x.n)).toEqual([3, 2, 1, 1, 1, 1])
    expect(r.ingresos).toBe(25)
    expect(r.rebotePct).toBeCloseTo(33.3)
    const ana = r.lista.find((p) => p.nombre === 'Ana')
    expect(ana?.dinero).toBe(25)
    expect(ana?.convirtio).toContain('compra')
  })
})

import { calificarDiagnostico, PREGUNTAS, regaloDeRuta, valorRegalo } from './regalos-propios'
describe('regalos propios', () => {
  it('califica el diagnóstico por área y elige lo más débil', () => {
    const r = calificarDiagnostico(PREGUNTAS.map((p) => (p.area === 'seguimiento' ? 0 : 2)))
    expect(r.areas.find((a) => a.area === 'seguimiento')?.puntaje).toBe(0)
    expect(r.total).toBe(75)
    expect(r.debil.area).toBe('seguimiento')
    expect(calificarDiagnostico(PREGUNTAS.map(() => 2)).debil.area).toBe('direccion')
  })
  it('valor de referencia solo si el producto está en el catálogo', () => {
    const r = regaloDeRuta('regalo-diagnostico')!
    expect(valorRegalo(r, [])).toBeNull()
    expect(valorRegalo(r, [{ codigo: 'LEVANTAMIENTO', precio_setup: 2800 } as never])?.precio).toBe(2800)
    expect(regaloDeRuta('regalo-nada')).toBeNull()
  })
})
