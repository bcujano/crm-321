import { describe, expect, it } from 'vitest'
import { instrucciones, limpiarCifras, validarRespuesta } from './yapping'

describe('yapping', () => {
  it('quita los puntos con cifras que la persona no dio (regla C) y lo avisa', () => {
    const r = limpiarCifras({ situacion: 'Me pagaron con un cheque sin fondos', ganchos: ['Perdí 3.000 dólares en una obra', 'El cheque que rebotó'], puntos: ['Eran 2 cuotas', 'Aprendí a pedir anticipo del 50%'], cierre: 'Comenta SISTEMA' },
      'tema: me pagaron con un cheque sin fondos, eran 2 cuotas')
    expect(r.ganchos).toEqual(['El cheque que rebotó'])
    expect(r.puntos).toEqual(['Eran 2 cuotas'])
    expect(r.avisos).toHaveLength(2)
  })
  it('el cierre siempre lleva la palabra clave', () => {
    expect(validarRespuesta({ cierre: 'Escríbeme' }, 'SISTEMA').cierre).toContain('SISTEMA')
    expect(validarRespuesta({ cierre: 'Comenta sistema si te pasó' }, 'SISTEMA').cierre).toBe('Comenta sistema si te pasó')
  })
  it('limita ganchos y puntos', () => {
    const v = validarRespuesta({ ganchos: ['a', 'b', 'c', 'd'], puntos: ['1', '2', '3', '4', '5', '6'] }, 'CASA')
    expect(v.ganchos).toHaveLength(3)
    expect(v.puntos).toHaveLength(5)
  })
  it('las instrucciones prohíben inventar y piden no repetir lo publicado', () => {
    const t = instrucciones({ marca: 'Byron Cujano', palabra: 'SISTEMA', destino: 'el sistema', hechos: ['El cheque sin fondos'] })
    expect(t).toContain('NO inventes cifras')
    expect(t).toContain('El cheque sin fondos')
    expect(t).toContain('«SISTEMA»')
  })
})
