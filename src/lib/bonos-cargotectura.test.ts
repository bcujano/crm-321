import { describe, expect, it } from 'vitest'
import { leerBonosPermanentes, listaBonos, porEtapa, valorBono } from './bonos-cargotectura'

const guardados = [
  { id: 'devolucion', etapa: 'reserva', texto: 'Te devolvemos el 100 % si desistes dentro de los {dias} días', miedo: '¿Y si me arrepiento?', etiqueta: 'Garantizado' },
  { id: 'estudio', etapa: 'firma', codigo: 'ESTUDIO_MERCADO', nivel: 'básico', texto: 'Estudio de mercado básico', miedo: '¿Hay demanda?', ayuda: 'estudio_mercado_basico' },
  { id: 'calculadora', etapa: 'antes', texto: 'Precio real', miedo: '¿Cuánto cuesta?', etiqueta: 'Gratis', enlace: '#arma' },
  { id: 'referido', etapa: 'despues', texto: '$500 por contrato', miedo: '¿Me deja algo?' },
  { id: 'sin-miedo', etapa: 'firma', texto: 'Algo sin miedo' },        // falta lo esencial: no entra
  { id: 'etapa-rara', etapa: 'nunca', texto: 'X', miedo: 'Y' },         // etapa desconocida: no entra
]

describe('bonos de cargotectura en dos capas', () => {
  it('lee la capa permanente: llena los días y descarta lo incompleto', () => {
    const l = leerBonosPermanentes(guardados, 10)
    expect(l.map((b) => b.id)).toEqual(['devolucion', 'estudio', 'calculadora', 'referido'])
    expect(l[0].texto).toBe('Te devolvemos el 100 % si desistes dentro de los 10 días')
    expect(l[1]).toMatchObject({ codigo: 'ESTUDIO_MERCADO', nivel: 'básico', ayuda: 'estudio_mercado_basico' })
    expect(leerBonosPermanentes(null)).toEqual([])
  })
  it('la promoción va encima, con su nombre y su fin; sin promo, solo la permanente; orden por etapa', () => {
    const perm = leerBonosPermanentes(guardados, 10).map((b) => ({ ...b, precio: b.codigo ? '$1.500 (básico) + IVA' : null, minimo: null }))
    const promo = { nombre: 'Black Friday de cargotectura', termina: '2026-11-28T00:00:00-05:00', bonos: [{ codigo: 'ADMIN_AIRBNB', texto: '3 meses sin comisión', etapa: 'despues' as const, miedo: '¿Quién lo administra?', precio: '30 %', minimo: null }] }
    const con = listaBonos(perm, promo)
    expect(con.map((b) => `${b.etapa}:${b.capa}`)).toEqual(['antes:permanente', 'reserva:permanente', 'firma:permanente', 'despues:permanente', 'despues:promocion'])
    expect(con.at(-1)).toMatchObject({ promo: 'Black Friday de cargotectura', termina: '2026-11-28T00:00:00-05:00' })
    const sin = listaBonos(perm, null)
    expect(sin.every((b) => b.capa === 'permanente')).toBe(true)
    expect(porEtapa(sin).map((e) => e.titulo)).toEqual(['Antes de comprar', 'Al reservar', 'Al firmar', 'Después de entregar'])
  })
  it('lo que vale: el precio del catálogo, si no su etiqueta, si no «Incluido»', () => {
    expect(valorBono({ precio: '$350 + IVA', etiqueta: 'Gratis' })).toBe('$350 + IVA')
    expect(valorBono({ precio: null, etiqueta: 'Gratis' })).toBe('Gratis')
    expect(valorBono({ precio: null })).toBe('Incluido')
  })
})
