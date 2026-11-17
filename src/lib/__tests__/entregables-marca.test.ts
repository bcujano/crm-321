import { describe, expect, it } from 'vitest'
import { entregablesDeMarca, WHATSAPP_ACADEMY, type Entregable } from '../entregables'

const lista: Entregable[] = [
  { id: 'whatsapp', tipo: 'whatsapp', nombre: 'Asesor 321', url: 'https://wa.me/593963970078' },
  { id: WHATSAPP_ACADEMY, tipo: 'whatsapp', nombre: 'Asesor AiUDA', url: 'https://wa.me/593985663057' },
  { id: 'curso:taller-prompting', tipo: 'curso', nombre: 'Curso', url: 'https://academy.321archlab.com/taller-prompting' },
]
const ids = (l: Entregable[]) => l.map((e) => e.id)

describe('cada marca con su WhatsApp', () => {
  it('AiUDA Academy solo ve el WhatsApp de Academy', () => {
    expect(ids(entregablesDeMarca(lista, 'AiUDA Academy'))).toEqual([WHATSAPP_ACADEMY, 'curso:taller-prompting'])
  })
  it('321 solo ve el WhatsApp de 321', () => {
    expect(ids(entregablesDeMarca(lista, '321 Soluciones Inmobiliarias'))).toEqual(['whatsapp', 'curso:taller-prompting'])
  })
  it('sin marca, lo de siempre (321)', () => {
    expect(ids(entregablesDeMarca(lista, undefined))).toEqual(['whatsapp', 'curso:taller-prompting'])
  })
  it('si Academy no tiene número cargado, no se queda sin WhatsApp', () => {
    expect(ids(entregablesDeMarca(lista.filter((e) => e.id !== WHATSAPP_ACADEMY), 'AiUDA'))).toEqual(['whatsapp', 'curso:taller-prompting'])
  })
})
