import { describe, expect, it } from 'vitest'
import { conPalabrasDelCatalogo, entregableDeRecurso, normalPalabra, palabrasDeMarca, problemasDe, resolverRecurso, type Recurso } from './recursos'
import { calcularPanelRecursos } from './panel-recursos'

const M321 = 'm-321', AIUDA = 'm-aiuda', BYRON = 'm-byron'
const rec = (x: Partial<Recurso>): Recurso => ({ id: x.palabra!, nombre: x.palabra!, tipo: 'ebook', entregable_id: null, url: null, marcas: [], producto_tabla: 'catalogo_321', producto_id: 'p',
  respuesta_publica: null, mensaje_privado: 'Hola', preguntas: ['¿Dónde?'], entrega_tras_preguntas: true, alias: [], estado: 'aprobado', nota: null, orden: 1, palabra: '', ...x })
const CASA = rec({ palabra: 'CASA', entregable_id: 'ebook:contenedores', marcas: [M321, BYRON], alias: ['CONTENEDOR'] })
const PROMPTING = rec({ palabra: 'PROMPTING', tipo: 'curso', entregable_id: 'curso:taller-prompting', marcas: [AIUDA], alias: ['TECLADO'] })
const PROYECTO = rec({ palabra: 'PROYECTO', tipo: 'landing', url: '/byroncujano/regalo-llamada', marcas: [BYRON] })
const SISTEMA = rec({ palabra: 'SISTEMA', tipo: 'diagnostico', marcas: [AIUDA, BYRON], estado: 'propuesta' })
const todos = [CASA, PROMPTING, PROYECTO, SISTEMA]

describe('catálogo de recursos', () => {
  it('normaliza la palabra sin tildes ni signos', () => {
    expect(normalPalabra(' Guía! ')).toBe('GUIA')
    expect(normalPalabra('baño')).toBe('BANO')
  })
  it('resuelve por recurso elegido, palabra, palabra vieja y mismo entregable', () => {
    expect(resolverRecurso(todos, { recursoId: 'PROMPTING', palabra: 'CASA' })?.recurso.palabra).toBe('PROMPTING')
    expect(resolverRecurso(todos, { palabra: 'casa' })).toMatchObject({ recurso: { palabra: 'CASA' }, via: 'palabra' })
    expect(resolverRecurso(todos, { palabra: 'Contenedor' })).toMatchObject({ recurso: { palabra: 'CASA' }, via: 'palabra vieja' })
    expect(resolverRecurso(todos, { palabra: 'DATOS', entregableId: 'curso:taller-prompting' })).toMatchObject({ recurso: { palabra: 'PROMPTING' }, via: 'mismo entregable' })
    expect(resolverRecurso(todos, { palabra: 'LLAMADA', entregableId: 'landing:byroncujano-regalo-llamada' })?.recurso.palabra).toBe('PROYECTO')
  })
  it('una palabra sin recurso (o de otra marca) va al asesor de su marca', () => {
    expect(resolverRecurso(todos, { palabra: 'TERRENO', entregableId: 'whatsapp' })).toBeNull()
    expect(resolverRecurso(todos, { palabra: 'CASA', marcaId: AIUDA })).toBeNull()
    expect(resolverRecurso(todos, { palabra: 'CASA', marcaId: M321 })?.recurso.palabra).toBe('CASA')
  })
  it('las fábricas solo reciben palabras aprobadas de su marca', () => {
    expect(palabrasDeMarca(todos, BYRON).map((x) => x.palabra)).toEqual(['CASA', 'PROYECTO'])   // SISTEMA es propuesta
    expect(palabrasDeMarca(todos, AIUDA).map((x) => x.palabra)).toEqual(['PROMPTING'])
  })
  it('las fichas de marca toman las palabras del catálogo; sin catálogo quedan las suyas', () => {
    const fichas = [{ id: AIUDA, contenido: { produccion: { activa: true, palabras_clave: [{ palabra: 'VIEJA', destino: 'x' }] } } }, { id: 'otra', contenido: { produccion: { palabras_clave: [{ palabra: 'OTRA', destino: 'y' }] } } }]
    const r = conPalabrasDelCatalogo(fichas, todos)
    expect((r[0].contenido.produccion as { palabras_clave: { palabra: string }[]; activa: boolean }).palabras_clave.map((x) => x.palabra)).toEqual(['PROMPTING'])
    expect((r[0].contenido.produccion as { activa: boolean }).activa).toBe(true)
    expect(r[1]).toBe(fichas[1])
  })
  it('no deja aprobar sin lo mínimo ni con palabras que chocan', () => {
    expect(problemasDe({ ...CASA, id: 'nuevo', palabra: 'CASA' }, todos)).toContain('La palabra CASA ya es de «CASA».')
    expect(problemasDe({ ...CASA, id: 'nuevo', palabra: 'CONTENEDOR', alias: [] }, todos).join(' ')).toMatch(/palabra vieja de «CASA»/)
    expect(problemasDe({ ...PROMPTING, alias: ['CONTENEDOR'] }, todos).join(' ')).toMatch(/CONTENEDOR ya responde con «CASA»/)
    const sinNada = problemasDe({ palabra: 'GUIA', nombre: 'Guía', tipo: 'ebook', marcas: [], preguntas: [] }, todos, { paraAprobar: true }).join(' ')
    expect(sinNada).toMatch(/marca/); expect(sinNada).toMatch(/entregable o el enlace/); expect(sinNada).toMatch(/producto/); expect(sinNada).toMatch(/privado/); expect(sinNada).toMatch(/pregunta/)
    expect(problemasDe(CASA, todos, { paraAprobar: true })).toEqual([])
    expect(problemasDe({ ...CASA, preguntas: ['a', 'b', 'c'] }, todos).join(' ')).toMatch(/Máximo 2/)
  })
  it('entrega el entregable listado o el enlace propio en el dominio del CRM', () => {
    expect(entregableDeRecurso(CASA, [{ id: 'ebook:contenedores', tipo: 'ebook', nombre: 'Ebook', url: 'https://x/e.pdf' }])?.url).toBe('https://x/e.pdf')
    expect(entregableDeRecurso(PROYECTO, [])?.url).toMatch(/\/byroncujano\/regalo-llamada$/)
    expect(entregableDeRecurso(SISTEMA, [])).toBeNull()
  })
})

describe('panel por recurso', () => {
  it('cuenta piezas, personas, WhatsApp, reuniones y dólares por recurso, y lo demás va al asesor de su marca', () => {
    const p = calcularPanelRecursos({
      recursos: todos, marcas: [{ id: M321, nombre: '321' }, { id: AIUDA, nombre: 'AiUDA' }, { id: BYRON, nombre: 'Byron' }],
      piezas: [
        { codigo: 'R-1', palabra: 'CASA', entregable_id: 'ebook:contenedores', recurso_id: null, marca_id: M321 },
        { codigo: 'R-2', palabra: 'CONTENEDOR', entregable_id: 'whatsapp', recurso_id: null, marca_id: M321 },
        { codigo: 'R-3', palabra: 'TERRENO', entregable_id: 'whatsapp', recurso_id: null, marca_id: M321 },
        { codigo: 'R-4', palabra: 'DATOS', entregable_id: 'curso:taller-prompting', recurso_id: null, marca_id: AIUDA },
      ],
      comentarios: [
        { lead_id: 'a', palabra: 'CASA', pieza: 'R-1', recurso: null }, { lead_id: 'a', palabra: 'CASA', pieza: 'R-1', recurso: null },
        { lead_id: 'b', palabra: 'CONTENEDOR', pieza: 'R-2', recurso: null }, { lead_id: 'c', palabra: 'TERRENO', pieza: 'R-3', recurso: null },
        { lead_id: 'prueba', palabra: 'CASA', pieza: 'R-1', recurso: null },
      ],
      leads: [{ id: 'a', telefono: '593' }, { id: 'b', telefono: null }, { id: 'c', telefono: '593' }],
      citas: [{ lead_id: 'a' }], cobros: [{ lead_id: 'a', monto: 600 }],
    })
    const casa = p.filas.find((f) => f.palabra === 'CASA')!
    expect(casa).toMatchObject({ piezas: 2, comentarios: 3, personas: 2, conWhatsapp: 1, conReunion: 1, pagaron: 1, dolares: 600 })
    expect(p.filas.find((f) => f.palabra === 'PROMPTING')).toMatchObject({ piezas: 1, comentarios: 0 })
    expect(p.filas.find((f) => f.clave === `asesor:${M321}`)).toMatchObject({ nombre: 'Asesor de 321', piezas: 1, personas: 1, conWhatsapp: 1 })
    expect(p.viejas.find((v) => v.palabra === 'CONTENEDOR')).toMatchObject({ recurso: 'CASA', via: 'palabra vieja' })
    expect(p.viejas.find((v) => v.palabra === 'TERRENO')).toMatchObject({ recurso: null, via: 'asesor de su marca' })
    expect(p.totales).toMatchObject({ piezas: 4, palabras: 4, conRecurso: 3 })
  })
})
