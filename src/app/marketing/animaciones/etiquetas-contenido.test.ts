// «Subir también a» (Byron, 2026-11-17): varias cuentas al configurar un reel, además de la principal y de los colaboradores.
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAX_CUENTAS_EXTRA, alternarCuentaExtra } from '@/lib/marketing/cuentas-extra'
import { EtiquetasContenido } from '@/app/marketing/animaciones/EtiquetasContenido'

const cuentas = [
  { ig_id: '11111111', usuario: 'tresdosuno.inmo', nombre: '321', pagina_id: 'p1' },
  { ig_id: '22222222', usuario: 'soybyroncujano', nombre: 'Byron', pagina_id: 'p2' },
  { ig_id: '33333333', usuario: 'aiuda.ia', nombre: 'AiUDA', pagina_id: 'p3' },
]
const dibujar = (props: Record<string, unknown>) => renderToString(createElement(EtiquetasContenido, { etiquetas: [], cuenta: '11111111', cuentas, alCambiar: () => undefined, ...props } as never)).replace(/<!-- -->/g, '')

describe('EtiquetasContenido · subir también a', () => {
  it('sin la propiedad `extras` no aparece (los demás usos del componente no cambian)', () => {
    expect(dibujar({})).not.toMatch(/También subir a/)
  })
  it('con `extras` ofrece las demás cuentas, sin la principal', () => {
    const html = dibujar({ extras: [] })
    expect(html).toMatch(/También subir a/)
    expect(html).toContain('@soybyroncujano'); expect(html).toContain('@aiuda.ia')
    expect(html).not.toMatch(/type="checkbox"[^>]*>[^<]*@tresdosuno\.inmo/)
  })
  it('cuenta las elegidas y las deja marcadas', () => {
    const html = dibujar({ extras: ['22222222'] })
    expect(html).toMatch(/También subir a \(1\)/)
    expect(html).toMatch(/checked=""[^>]*>\s*<span[^>]*>@soybyroncujano|checked=""[^>]*\/?>[^<]*@soybyroncujano/)
  })
  it('sin cuenta principal no se pueden elegir adicionales y lo dice', () => {
    expect(dibujar({ extras: [], cuenta: '' })).toMatch(/Elige primero la cuenta principal/)
  })
  it('explica que cada cuenta recibe una copia si el reel puede salir por su marca', () => {
    expect(dibujar({ extras: [] })).toMatch(/copia/i)
  })
})

describe('alternarCuentaExtra', () => {
  it('agrega y quita', () => {
    expect(alternarCuentaExtra([], '22222222', '11111111')).toEqual(['22222222'])
    expect(alternarCuentaExtra(['22222222', '33333333'], '22222222', '11111111')).toEqual(['33333333'])
  })
  it('no agrega la principal ni un id inválido', () => {
    expect(alternarCuentaExtra([], '11111111', '11111111')).toEqual([])
    expect(alternarCuentaExtra([], 'x', '11111111')).toEqual([])
  })
  it('respeta el máximo', () => {
    const llenas = Array.from({ length: MAX_CUENTAS_EXTRA }, (_, i) => `4000000${i}`)
    expect(alternarCuentaExtra(llenas, '59999999', '11111111')).toEqual(llenas)
  })
})
