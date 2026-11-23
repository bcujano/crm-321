import { describe, expect, it } from 'vitest'
import { armarMatriz, avisosDe, type Linea, type Mezcla } from './lineas-ofertas'
import { palabrasParaPieza, problemasDe, type Recurso } from './recursos'
import { ofertasParaGenerar } from './generar-linea'
import { calcularPanelRecursos } from './panel-recursos'

const M321 = 'm321', AIUDA = 'maiuda'
const rec = (x: Partial<Recurso>): Recurso => ({ id: x.palabra!, nombre: x.palabra!, tipo: 'diagnostico', entregable_id: null, url: null, marcas: [M321], producto_tabla: 'catalogo_321', producto_id: 'p',
  respuesta_publica: null, mensaje_privado: 'Hola', preguntas: ['¿Dónde?'], entrega_tras_preguntas: false, alias: [], estado: 'propuesta', nota: null, orden: 1, palabra: '', linea_id: null, ...x })
const linea = (x: Partial<Linea>): Linea => ({ id: x.clave!, marca_id: M321, clave: '', nombre: x.clave!, publico: null, peso: 0, encuesta: null, estado: 'activa', nota: null, orden: 1, ...x })
const fichas = [{ id: M321, nombre: '321', contenido: { cuenta: '@321', redes: { ig_id: '1' }, produccion: { lineas_negocio: [{ id: 'aportantes', nombre: 'Aportantes', publico: 'x', palabras: ['POTENCIAL'], activa: true }] } } },
  { id: AIUDA, nombre: 'AiUDA', contenido: { redes: { ig_id: '2' } } }]
const POTENCIAL = rec({ palabra: 'POTENCIAL', estado: 'aprobado', linea_id: 'aportantes', alias: ['LOTE'] })
const RETORNO = rec({ palabra: 'RETORNO', linea_id: 'inversionistas' })
const KIT = rec({ palabra: 'KIT', marcas: [AIUDA], estado: 'aprobado' })

describe('matriz de líneas y ofertas', () => {
  it('arma marca → líneas → ofertas; solo las aprobadas pueden pedir palabra', () => {
    const [m] = armarMatriz(fichas, [linea({ clave: 'aportantes', peso: 60 }), linea({ clave: 'inversionistas', peso: 40, estado: 'propuesta' })], [POTENCIAL, RETORNO, KIT], [])
    expect(m.fuente).toBe('matriz')
    expect(m.lineas.map((l) => [l.clave, l.ofertas.map((o) => o.palabra), l.activas.map((o) => o.palabra)])).toEqual([['aportantes', ['POTENCIAL'], ['POTENCIAL']], ['inversionistas', ['RETORNO'], []]])
    expect(m.avisos).toEqual(['aportantes pesa 60 %: pasa del tope de 40 %.'])
  })
  it('sin la tabla de líneas lee las de la ficha y empareja las ofertas por palabra o palabra vieja', () => {
    const [m] = armarMatriz(fichas, null, [{ ...POTENCIAL, linea_id: null }], [])
    expect(m.fuente).toBe('ficha')
    expect(m.lineas[0]).toMatchObject({ clave: 'aportantes', estado: 'activa' })
    expect(m.lineas[0].activas.map((o) => o.palabra)).toEqual(['POTENCIAL'])
  })
  it('avisa pesos que no suman 100, líneas sobre el 40 %, mezcla que no suma 100 y línea activa sin oferta aprobada', () => {
    const l = (clave: string, peso: number, activas = 1) => ({ ...linea({ clave, peso }), ofertas: [], activas: Array(activas).fill(POTENCIAL) })
    const mezcla = { marca_id: M321, estado: 'propuesta', captar: 30, guardar: 30, conversar: 30, compartir: 0, seguir: 0 } as Mezcla
    const a = avisosDe([l('a', 50), l('b', 30, 0)], mezcla).join(' | ')
    expect(a).toMatch(/suman 80 %/); expect(a).toMatch(/a pesa 50 %/); expect(a).toMatch(/b está activa pero no tiene ninguna oferta aprobada/); expect(a).toMatch(/mezcla de intenciones suma 90 %/)
  })
})

describe('palabras de una pieza de fábrica', () => {
  const todos = [POTENCIAL, RETORNO, KIT, rec({ palabra: 'VALOR', estado: 'aprobado' })]
  it('una pieza que no es «captar» no recibe palabras', () => {
    expect(palabrasParaPieza(todos, { intencion: 'guardar', marca_id: M321 })).toBeNull()
  })
  it('con palabra asignada por su línea se queda con ella (o con la nueva, si era palabra vieja)', () => {
    expect(palabrasParaPieza(todos, { intencion: 'captar', palabra_asignada: 'POTENCIAL', marca_id: M321 })?.map((x) => x.palabra)).toEqual(['POTENCIAL'])
    expect(palabrasParaPieza(todos, { palabra_asignada: 'lote', marca_id: M321 })?.map((x) => x.palabra)).toEqual(['POTENCIAL'])
  })
  it('una palabra asignada sin oferta aprobada no se toca (la producción decide)', () => {
    expect(palabrasParaPieza(todos, { palabra_asignada: 'RETORNO', marca_id: M321 })).toBeNull()
    expect(palabrasParaPieza(todos, { palabra_asignada: 'TERRENO', marca_id: M321 })).toBeNull()
  })
  it('sin asignar: las aprobadas de su marca; con oferta elegida, solo esa', () => {
    expect(palabrasParaPieza(todos, { marca_id: M321 })?.map((x) => x.palabra)).toEqual(['POTENCIAL', 'VALOR'])
    expect(palabrasParaPieza(todos, { recurso_id: 'VALOR', marca_id: M321 })?.map((x) => x.palabra)).toEqual(['VALOR'])
  })
})

describe('una palabra, una marca', () => {
  it('no deja una oferta en dos marcas', () => {
    expect(problemasDe({ ...POTENCIAL, marcas: [M321, AIUDA] }, [POTENCIAL]).join(' ')).toMatch(/una sola marca/)
  })
  it('no deja repetir la palabra de otra marca, ni como palabra vieja', () => {
    expect(problemasDe(rec({ id: 'n', palabra: 'KIT' }), [KIT]).join(' ')).toMatch(/ya es de/)
    expect(problemasDe(rec({ id: 'n', palabra: 'X', alias: ['KIT'] }), [KIT]).join(' ')).toMatch(/KIT ya responde/)
  })
})

describe('Generar', () => {
  it('con oferta aprobada capta con ella; sin aprobar, o línea sin aprobadas, sale sin palabra', () => {
    expect(ofertasParaGenerar([POTENCIAL, RETORNO])).toEqual({ lista: [POTENCIAL], captar: true })
    expect(ofertasParaGenerar([POTENCIAL, RETORNO], 'RETORNO')).toEqual({ lista: [RETORNO], captar: false })
    expect(ofertasParaGenerar([RETORNO])).toEqual({ lista: [], captar: false })
  })
})

describe('resultado por línea', () => {
  it('suma piezas, publicadas, alcance y personas por la línea de la pieza o la de su oferta', () => {
    const p = calcularPanelRecursos({ recursos: [POTENCIAL], marcas: [{ id: M321, nombre: '321' }],
      piezas: [
        { codigo: 'A', palabra: 'POTENCIAL', entregable_id: null, recurso_id: null, marca_id: M321, publicada: true, alcance: 500 },
        { codigo: 'B', palabra: '', entregable_id: null, recurso_id: null, marca_id: M321, linea: 'aportantes', publicada: true, alcance: 300 },
        { codigo: 'C', palabra: 'VALOR', entregable_id: null, recurso_id: null, marca_id: M321, linea: 'captacion' },
      ],
      comentarios: [{ lead_id: 'x', palabra: 'POTENCIAL', pieza: 'A', recurso: null }], leads: [{ id: 'x', telefono: '593' }], citas: [], cobros: [],
      lineaDeRecurso: new Map([['POTENCIAL', `${M321}:aportantes`]]) })
    expect(p.porLinea[`${M321}:aportantes`]).toMatchObject({ piezas: 2, publicadas: 2, alcance: 800, comentarios: 1, personas: 1, conWhatsapp: 1 })
    expect(p.porLinea[`${M321}:captacion`]).toMatchObject({ piezas: 1, publicadas: 0 })
    expect(p.filas.find((f) => f.palabra === 'POTENCIAL')).toMatchObject({ piezas: 1, publicadas: 1, alcance: 500 })
  })
})
