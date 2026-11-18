import { describe, expect, it } from 'vitest'
import { entregablesDeFicha, mencionesProhibidas, puedeSalirPor, type FichaMarca } from '../marketing/marcas'
import type { Entregable } from '../entregables'

const ficha = (nombre: string, ig: string, identidad: FichaMarca['contenido']['identidad']): FichaMarca => ({ id: nombre, nombre, contenido: { cuenta: '@x', redes: { ig_id: ig }, identidad } })
const M321 = ficha('321 Soluciones Inmobiliarias', '1', { lineas: ['inmobiliaria'], whatsapp: '593963970078', no_nombra: ['aiuda', 'iacademy', 'cursos', 'el curso', 'taller de'] })
const AIUDA = ficha('AiUDA Academy', '2', { lineas: ['ia'], whatsapp: '593985663057', no_nombra: ['321', 'tres dos uno'] })
const BYRON = ficha('Byron Cujano', '3', { lineas: ['inmobiliaria', 'ia'], whatsapp: '593985663057', no_nombra: ['te paso el curso'], no_ofrece: ['curso'] })
const LISTA: Entregable[] = [
  { id: 'whatsapp', tipo: 'whatsapp', nombre: 'WhatsApp 321', url: 'https://wa.me/593963970078' },
  { id: 'curso:taller', tipo: 'curso', nombre: 'Curso: Taller de Prompting', url: 'a' },
  { id: 'ebook:casa', tipo: 'ebook', nombre: 'Ebook: contenedores', url: 'b', linea: 'inmobiliaria' },
  { id: 'ebook:ia', tipo: 'ebook', nombre: 'Ebook: IA', url: 'c', linea: 'ia' },
]
const ids = (l: Entregable[]) => l.map((e) => e.id)

describe('entregables de cada marca', () => {
  it('321 nunca ve cursos ni lo de IA, y manda a su WhatsApp', () => {
    const l = entregablesDeFicha(LISTA, M321)
    expect(ids(l)).toEqual(['whatsapp', 'ebook:casa'])
    expect(l[0].url).toContain('593963970078')
  })
  it('AiUDA ve cursos y lo de IA, con su WhatsApp', () => {
    const l = entregablesDeFicha(LISTA, AIUDA)
    expect(ids(l)).toEqual(['whatsapp', 'curso:taller', 'ebook:ia'])
    expect(l[0].url).toContain('593985663057')
  })
  it('Byron ve las dos líneas pero nunca cursos', () => {
    expect(ids(entregablesDeFicha(LISTA, BYRON))).toEqual(['whatsapp', 'ebook:casa', 'ebook:ia'])
    expect(ids(entregablesDeFicha(LISTA, BYRON, 'inmobiliaria'))).toEqual(['whatsapp', 'ebook:casa'])
  })
})

describe('lo que cada cuenta no puede decir', () => {
  it('321 no nombra AiUDA ni talleres; «concurso» no cuenta como curso', () => {
    expect(mencionesProhibidas('Comenta GASTOS y te mando el Taller de Prompting de @AiUDA', { no_nombra: M321.contenido.identidad!.no_nombra! })).toEqual(['aiuda', 'taller de'])
    expect(mencionesProhibidas('las bases de un concurso y el recurso del predio', { no_nombra: M321.contenido.identidad!.no_nombra! })).toEqual([])
  })
  it('AiUDA no nombra 321, pero «1321» o «3210» no cuentan', () => {
    expect(mencionesProhibidas('En 321 lo hacemos así', { no_nombra: ['321'] })).toEqual(['321'])
    expect(mencionesProhibidas('Llama al 0981321999 o 3210', { no_nombra: ['321'] })).toEqual([])
  })
})

describe('cambiar una pieza hecha de cuenta', () => {
  const pieza = { caption: 'Comenta CLIENTES y te mando el curso de AiUDA Academy', parametros: { marca_agua: { marca: 'AiUDA Academy' } }, generacion: null }
  it('no deja pasar a 321 una pieza de AiUDA', () => {
    expect(puedeSalirPor(pieza, M321)).toMatch(/marca de agua/)
  })
  it('sí la deja en AiUDA', () => {
    expect(puedeSalirPor(pieza, AIUDA)).toBeNull()
  })
  it('no deja pasar a AiUDA una pieza que dice 321, aunque no tenga marca de agua', () => {
    expect(puedeSalirPor({ caption: 'En 321 el agente responde a las 2 a. m.', parametros: {} }, AIUDA)).toMatch(/321/)
  })
  it('una pieza hecha antes de que la marca cambiara de nombre sigue siendo suya (por la ficha o por el nombre anterior)', () => {
    const vieja = { marca_agua: { marca: '321 Negocios Inmobiliario' } }
    expect(puedeSalirPor({ caption: 'ok', parametros: { ...vieja, marca_id: M321.id } }, M321)).toBeNull()
    expect(puedeSalirPor({ caption: 'ok', parametros: vieja }, M321)).toMatch(/marca de agua/)
    expect(puedeSalirPor({ caption: 'ok', parametros: vieja }, { ...M321, contenido: { ...M321.contenido, nombres_anteriores: ['321 Negocios Inmobiliario'] } })).toBeNull()
    expect(puedeSalirPor({ caption: 'ok', parametros: { ...vieja, marca_id: M321.id } }, BYRON)).toMatch(/marca de agua/)
  })
  it('no deja a Byron prometer un curso', () => {
    expect(puedeSalirPor({ caption: 'ok', parametros: { entregable: { id: 'curso:x', tipo: 'curso' } } }, BYRON)).toMatch(/curso/)
  })
})
