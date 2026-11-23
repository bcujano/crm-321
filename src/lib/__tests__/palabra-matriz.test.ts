import { describe, expect, it } from 'vitest'
import { motivoPalabraCon } from '@/lib/marketing/palabra-matriz'
import { intencionDeMezcla, rotacionPorPeso, type LineaNegocio } from '@/lib/marketing/produccion-continua'
import type { Recurso } from '@/lib/marketing/recursos'

const rec = (palabra: string, marcas: string[], estado: Recurso['estado'] = 'aprobado', alias: string[] = []): Recurso => ({ id: palabra, palabra, nombre: palabra, tipo: 'reunion', entregable_id: null, url: null, marcas,
  producto_tabla: null, producto_id: null, respuesta_publica: null, mensaje_privado: null, preguntas: [], entrega_tras_preguntas: false, alias, estado, nota: null, orden: 0 })
const aprobadas = [rec('KIT', ['aiuda']), rec('SISTEMA', ['byron'])]

describe('control fijo de palabras (orden 2)', () => {
  it('deja pasar una oferta aprobada de su marca y una pieza sin palabra', () => {
    expect(motivoPalabraCon(aprobadas, { parametros: { palabra_clave: 'kit', marca_id: 'aiuda' } }, true)).toBeNull()
    expect(motivoPalabraCon(aprobadas, { parametros: { marca_id: 'aiuda' } }, true)).toBeNull()
  })
  it('acepta la palabra vieja de una oferta aprobada de su marca', () => {
    expect(motivoPalabraCon([rec('PRECIO', ['321'], 'aprobado', ['TERRENO'])], { parametros: { palabra_clave: 'terreno', marca_id: '321' } }, true)).toBeNull()
  })
  it('frena una palabra inventada, una de otra marca y la vieja de una oferta sin aprobar o de otra marca', () => {
    expect(motivoPalabraCon(aprobadas, { parametros: { palabra_clave: 'SUEGRA', marca_id: 'aiuda' } }, true)).toMatch(/no es una oferta aprobada/)
    expect(motivoPalabraCon(aprobadas, { parametros: { palabra_clave: 'KIT', marca_id: 'byron' } }, true)).toMatch(/otra marca/)
    expect(motivoPalabraCon([rec('PRECIO', ['321'], 'propuesta', ['TERRENO'])], { parametros: { palabra_clave: 'TERRENO', marca_id: '321' } }, true)).toMatch(/no es una oferta aprobada/)
    expect(motivoPalabraCon([rec('PRECIO', ['321'], 'aprobado', ['TERRENO'])], { parametros: { palabra_clave: 'TERRENO', marca_id: 'byron' } }, true)).toMatch(/otra marca/)
  })
  it('no toca las piezas de una campaña', () => {
    expect(motivoPalabraCon(aprobadas, { parametros: { palabra_clave: 'ECUADOR', marca_id: '321', campana: 'black_friday' } }, true)).toBeNull()
  })
})

describe('rotación por peso y mezcla', () => {
  const l = (id: string, peso: number): LineaNegocio => ({ id, nombre: id, publico: '', regalo: '', palabras: [], activa: true, peso })
  it('cada 10 % es una vuelta, intercaladas', () => {
    expect(rotacionPorPeso([l('a', 30), l('b', 10)]).map((x) => x.id)).toEqual(['a', 'b', 'a', 'a'])
    expect(rotacionPorPeso([l('a', 0), l('b', 0)]).map((x) => x.id)).toEqual(['a', 'b'])
  })
  it('la mezcla solo manda si está aprobada y respeta sus porcentajes', () => {
    const m = { marca_id: 'x', estado: 'aprobada' as const, captar: 50, guardar: 50, conversar: 0, compartir: 0, seguir: 0 }
    expect(intencionDeMezcla({ ...m, estado: 'propuesta' }, 1)).toBeNull()
    const v = Array.from({ length: 20 }, (_, k) => intencionDeMezcla(m, k))
    expect(v.filter((x) => x === 'captar')).toHaveLength(10)
    expect(v.filter((x) => x === 'guardar')).toHaveLength(10)
  })
})
