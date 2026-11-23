import { describe, expect, it } from 'vitest'
import { agruparPruebas, calcularCorte, calcularTablero, type MedidaPieza } from './indicadores'

const ahora = Date.parse('2026-11-22T20:00:00Z')
const hace = (d: number) => new Date(ahora - d * 86400e3).toISOString()
const dia = (d: number) => new Date(ahora - d * 86400e3).toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' })
const pieza = (tipo: string, d: number, o: Partial<MedidaPieza> = {}): MedidaPieza => ({ cuenta_ig: 'ig1', tipo, publicado_at: hace(d), alcance: 1000, vistas: 2000, me_gusta: 50, comentarios: 4, guardados: 20, compartidos: 10, seg_promedio: 6, salto_pct: 40, respuestas: null, ...o })

describe('calcularTablero', () => {
  const t = calcularTablero({
    cuentas: [{ cuenta: '321', ig: 'ig1' }],
    ig: { ig1: { [dia(1)]: { alcance: 3000, noSeguidores: 2800, visitasPerfil: 13, seguidoresNuevos: 4 }, [dia(2)]: { alcance: 1000, noSeguidores: 900, visitasPerfil: 7, seguidoresNuevos: 1 } } },
    piezas: [pieza('reel', 1), pieza('reel', 1, { salto_pct: 60, seg_promedio: 10, alcance: 3000, compartidos: 30, guardados: 60, me_gusta: 150 }), pieza('historia', 1, { respuestas: 3, me_gusta: null, comentarios: null, guardados: null }), pieza('reel', 9)],
    eventos: [{ cuenta: '321', fecha: hace(1) }, { cuenta: '321', fecha: hace(1) }, { cuenta: 'otra', fecha: hace(1) }],
    leads: [{ cuenta: '321', creado: hace(1), stage: 'calificado', fechaCierre: null, monto: null }, { cuenta: '321', creado: hace(1), stage: 'cerrado_ganado', fechaCierre: hace(1), monto: 4200 }, { cuenta: '321', creado: hace(1), stage: 'nuevo', fechaCierre: null, monto: null }],
    citas: [{ cuenta: '321', creada: hace(1) }],
  }, ahora)
  const c = t.cuentas[0], ayer = c.dias.find((x) => x.dia === dia(1))!.v
  it('siete días y la semana anterior', () => { expect(c.dias).toHaveLength(7); expect(c.anterior.piezas).toBe(1) })
  it('alcance y no seguidores salen de la cuenta, no de sumar piezas', () => { expect(ayer.alcance).toBe(3000); expect(ayer.noSeguidores).toBe(2800); expect(c.semana.alcance).toBe(4000) })
  it('salto y tiempo son la mediana de los reels; las tasas, por 1.000 de alcance de lo publicado', () => {
    expect(ayer.saltoPct).toBe(50); expect(ayer.tiempoSeg).toBe(8)
    expect(ayer.enviosPor1000).toBeCloseTo(10); expect(ayer.guardadosPor1000).toBeCloseTo(20); expect(ayer.meGustaPor1000).toBeCloseTo(50)
  })
  it('respuestas de historias solo de las historias; los votos nunca se inventan', () => { expect(ayer.respuestasHistorias).toBe(3); expect(ayer.votosEncuesta).toBeNull() })
  it('conversaciones, con datos, citas, ventas y dólares', () => {
    expect(ayer.conversaciones).toBe(2); expect(ayer.conDatos).toBe(2); expect(ayer.citas).toBe(1); expect(ayer.ventas).toBe(1); expect(ayer.dolares).toBe(4200)
  })
  it('un día sin datos de Instagram queda sin dato, no en cero', () => { expect(c.dias[0].v.alcance).toBeNull(); expect(c.dias[0].v.saltoPct).toBeNull() })
  it('sin la migración de citas lo dice', () => {
    const s = calcularTablero({ cuentas: [{ cuenta: '321', ig: 'ig1' }], ig: {}, piezas: [], eventos: [], leads: [], citas: null }, ahora)
    expect(s.cuentas[0].semana.citas).toBeNull(); expect(s.sinDato.join(' ')).toContain('113')
  })
})

describe('agruparPruebas', () => {
  const p = (grupo: string | null, o = {}) => ({ codigo: 'R-1', cuenta: '321', tema: 't', grupo, variante: 'A', ganador: false, graduada: null as boolean | null, saltoPct: null, tiempoSeg: null, enviosPor1000: null, ...o })
  it('agrupa por grupo de prueba con su ganador y si pasó a seguidores', () => {
    const g = agruparPruebas([p('g1'), p('g1', { ganador: true, graduada: true, codigo: 'R-2' }), p(null)])
    expect(g).toHaveLength(1); expect(g[0].variantes).toBe(2); expect(g[0].ganador!.codigo).toBe('R-2'); expect(g[0].graduada).toBe(true)
    expect(agruparPruebas([p('g2')])[0].graduada).toBeNull() // no se guarda: sin dato
  })
})

describe('calcularCorte (línea)', () => {
  const ahoraL = Date.parse('2026-11-22T20:00:00Z')
  const haceL = (d: number) => new Date(ahoraL - d * 86400e3).toISOString()
  const pz = (linea: string | null, d: number): MedidaPieza => ({ linea, cuenta_ig: 'ig1', tipo: 'reel', publicado_at: haceL(d), alcance: 2000, vistas: 0, me_gusta: 0, comentarios: 0, guardados: 0, compartidos: 0, seg_promedio: null, salto_pct: null, respuestas: null })
  const f = calcularCorte({
    cuentas: [{ cuenta: '321', ig: 'ig1' }],
    piezas: [pz('Aportantes', 1), pz('Aportantes', 2), pz('Inversionistas', 1), pz(null, 1), pz('Aportantes', 9)],
    eventos: [{ cuenta: '321', fecha: haceL(1), linea: 'Aportantes' }, { cuenta: '321', fecha: haceL(2), linea: 'Aportantes' }, { cuenta: '321', fecha: haceL(1), linea: null }],
    leads: [{ cuenta: '321', linea: 'Aportantes', creado: haceL(1), stage: 'cerrado_ganado', fechaCierre: haceL(1), monto: 3000 }],
    citas: [{ cuenta: '321', creada: haceL(1), linea: 'Aportantes' }],
  }, 'linea', ahoraL)
  const ap = f.find((x) => x.linea === 'Aportantes')!
  it('separa por línea, semana y anterior', () => { expect(ap.semana.piezas).toBe(2); expect(ap.anterior.piezas).toBe(1); expect(f.map((x) => x.linea).sort()).toEqual(['Aportantes', 'Inversionistas', 'Sin línea']) })
  it('conversaciones por 1.000 de alcance, calificadas, citas, ventas y dólares de la línea', () => {
    expect(ap.semana.conversaciones).toBe(2); expect(ap.semana.conversacionesPor1000).toBeCloseTo(0.5)
    expect(ap.semana.conDatos).toBe(1); expect(ap.semana.citas).toBe(1); expect(ap.semana.ventas).toBe(1); expect(ap.semana.dolares).toBe(3000)
  })
  it('lo que no trae línea queda en «Sin línea» y una línea sin conversaciones muestra cero', () => {
    expect(f.find((x) => x.linea === 'Sin línea')!.semana.conversaciones).toBe(1); expect(f.find((x) => x.linea === 'Inversionistas')!.semana.conversaciones).toBe(0)
  })
})

describe('calcularCorte (oferta)', () => {
  const ahoraO = Date.parse('2026-11-22T20:00:00Z')
  const haceO = (d: number) => new Date(ahoraO - d * 86400e3).toISOString()
  const pz = (linea: string | null, oferta: string | null, d: number): MedidaPieza => ({ linea, oferta, cuenta_ig: 'ig1', tipo: 'reel', publicado_at: haceO(d), alcance: 1000, vistas: 0, me_gusta: 0, comentarios: 0, guardados: 0, compartidos: 0, seg_promedio: null, salto_pct: null, respuestas: null })
  const base = {
    cuentas: [{ cuenta: '321', ig: 'ig1' }],
    piezas: [pz('Cargotectura', 'casa', 1), pz('Cargotectura', 'CASA', 2), pz('Cargotectura', 'PRECIO', 1), pz('Aportantes', 'POTENCIAL', 1), pz(null, null, 1)],
    eventos: [{ cuenta: '321', fecha: haceO(1), linea: 'Cargotectura', oferta: 'CASA', tipo: 'comentario' as const }, { cuenta: '321', fecha: haceO(1), linea: 'Cargotectura', oferta: 'Casa', tipo: 'whatsapp' as const }],
    leads: [{ cuenta: '321', linea: 'Cargotectura', oferta: 'CASA', creado: haceO(1), stage: 'cerrado_ganado', fechaCierre: haceO(1), monto: 3000 }],
    citas: [{ cuenta: '321', creada: haceO(1), linea: 'Cargotectura', oferta: 'CASA' }],
  }
  it('por oferta: la palabra se une sin importar mayúsculas ni tildes y la línea no separa', () => {
    const f = calcularCorte(base, 'oferta', ahoraO), casa = f.find((x) => x.oferta === 'CASA')!
    expect(casa.semana.piezas).toBe(2); expect(casa.semana.comentarios).toBe(1); expect(casa.semana.conversaciones).toBe(2); expect(casa.semana.citas).toBe(1); expect(casa.semana.ventas).toBe(1); expect(casa.semana.dolares).toBe(3000)
    expect(f.some((x) => x.oferta === 'Sin oferta')).toBe(true)
  })
  it('línea y oferta juntas', () => {
    const f = calcularCorte(base, 'linea_oferta', ahoraO)
    expect(f.find((x) => x.linea === 'Cargotectura' && x.oferta === 'PRECIO')!.semana.conversaciones).toBe(0)
    expect(f.find((x) => x.linea === 'Aportantes' && x.oferta === 'POTENCIAL')!.semana.piezas).toBe(1)
  })
})
