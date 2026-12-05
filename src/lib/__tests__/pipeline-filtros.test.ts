import { describe, it, expect } from 'vitest'
import { SIN_FILTROS, SIN_ASESOR, coincideBusqueda, contarFiltros, filtrarLeads, hayFiltros, opcionesDeFiltros } from '../pipeline-filtros'
import type { Lead } from '@/types'

const l = (o: Partial<Lead>) => ({ id: 'x', nombre: 'Ana Pérez', telefono: '+593 99 123 4567', servicio_detalle: 'Casa en Cumbayá', ubicacion_proyecto: 'Quito', stage: 'nuevo', source: 'instagram', agent_id: null, ...o }) as Lead

describe('filtros del Pipeline', () => {
  it('sin filtros devuelve todo', () => { const a = [l({})]; expect(filtrarLeads(a, SIN_FILTROS)).toBe(a); expect(hayFiltros(SIN_FILTROS)).toBe(false) })
  it('busca sin tildes y por varias palabras', () => {
    expect(coincideBusqueda(l({}), 'perez cumbaya')).toBe(true)
    expect(coincideBusqueda(l({}), 'perez guayaquil')).toBe(false)
  })
  it('busca por teléfono con 4 o más dígitos', () => {
    expect(coincideBusqueda(l({}), '4567')).toBe(true)
    expect(coincideBusqueda(l({}), '999')).toBe(false)
  })
  it('filtra por asesor, fuente y etapa', () => {
    const a = [l({ id: '1', agent_id: 'a1' }), l({ id: '2', source: 'facebook' }), l({ id: '3', stage: 'negociacion' })]
    expect(filtrarLeads(a, { ...SIN_FILTROS, asesor: 'a1' }).map((x) => x.id)).toEqual(['1'])
    expect(filtrarLeads(a, { ...SIN_FILTROS, asesor: SIN_ASESOR }).map((x) => x.id)).toEqual(['2', '3'])
    expect(filtrarLeads(a, { ...SIN_FILTROS, fuente: 'facebook' }).map((x) => x.id)).toEqual(['2'])
    expect(filtrarLeads(a, { ...SIN_FILTROS, etapa: 'negociacion' }).map((x) => x.id)).toEqual(['3'])
    expect(contarFiltros({ ...SIN_FILTROS, asesor: 'a1', fuente: 'facebook' })).toBe(2)
  })
  it('las opciones cuentan sobre todos los leads', () => {
    const o = opcionesDeFiltros([l({ agent_id: 'a1' }), l({}), l({})], (id) => (id === 'a1' ? 'Luis' : undefined))
    expect(o.asesores).toEqual([{ valor: 'a1', etiqueta: 'Luis', n: 1 }, { valor: SIN_ASESOR, etiqueta: 'Sin asesor', n: 2 }])
    expect(o.fuentes[0].n).toBe(3)
  })
})
