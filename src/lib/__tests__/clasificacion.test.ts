import { describe, expect, it } from 'vitest'
import { clasificarLead, clasificacionDe, esEcoDePrecio, textoDelCliente } from '@/lib/clasificacion'

describe('clasificarLead', () => {
  it('la señal fuerte del resumen gana a una palabra suelta del cliente', () => {
    const c = clasificarLead({ servicio_detalle: 'Suite Container 20 m2', notas: 'Cliente: quiero una casa' })
    expect(c.familia).toBe('modular')
  })
  it('sin coincidencias queda sin clasificar', () => {
    expect(clasificarLead({ servicio_detalle: 'hola' }).familia).toBe('sin_clasificar')
  })
  it('detecta leads de prueba por nombre o etiqueta', () => {
    expect(clasificarLead({ nombre: 'Lead de prueba' }).es_prueba).toBe(true)
    expect(clasificarLead({ nombre: 'Ana', tags: ['test'] }).es_prueba).toBe(true)
    expect(clasificarLead({ nombre: 'Ana' }).es_prueba).toBe(false)
  })
  it('reconoce el mensaje por defecto de un anuncio de Meta', () => {
    expect(clasificarLead({ notas: 'Cliente: Quiero más información sobre esto' }).vino_de_anuncio).toBe(true)
  })
})

describe('textoDelCliente', () => {
  it('extrae solo lo que dijo el cliente', () => {
    expect(textoDelCliente('Cliente: busco terreno -> Agente: claro')).toBe('busco terreno ')
  })
})

describe('esEcoDePrecio', () => {
  it('descarta valores a ±1 % de un precio publicado', () => {
    expect(esEcoDePrecio(23000, [23000])).toBe(true)
    expect(esEcoDePrecio(23200, [23000])).toBe(true)
    expect(esEcoDePrecio(25000, [23000])).toBe(false)
    expect(esEcoDePrecio(100, [0])).toBe(false)
  })
})

describe('clasificacionDe', () => {
  it('respeta la familia guardada', () => {
    expect(clasificacionDe({ servicio_detalle: 'container', familia: 'arriendo' }).familia).toBe('arriendo')
  })
  it('ignora una familia guardada inválida', () => {
    expect(clasificacionDe({ servicio_detalle: 'container', familia: 'xyz' }).familia).toBe('modular')
  })
})
