import { describe, expect, it } from 'vitest'
import { nivelAnuncio, pilarDe, type Pilar } from '../radar-descubrir'

const pilares: Pilar[] = [
  { id: 'cargotectura', nombre: 'Cargotectura', palabras: ['contenedor', 'container', 'modular'] },
  { id: 'corretaje', nombre: 'Corretaje', palabras: ['inmobiliaria', 'bienes raíces', 'departamento'] },
]

describe('pilarDe', () => {
  it('elige el pilar con más palabras, sin importar tildes ni mayúsculas', () => {
    expect(pilarDe('Casas CONTENEDOR y container modular en Quito; una inmobiliaria', pilares)).toEqual({ pilar: 'cargotectura', relevancia: 3 })
    expect(pilarDe('Bienes raices y departamentos', pilares)).toEqual({ pilar: 'corretaje', relevancia: 2 })
  })
  it('sin palabras de ningún pilar no sirve', () => {
    expect(pilarDe('recetas de cocina', pilares)).toEqual({ pilar: null, relevancia: 0 })
  })
})

describe('nivelAnuncio', () => {
  const hace = (d: number) => new Date(Date.now() - d * 86400e3).toISOString()
  it('activo con 30 días o más es ganador; con 14, prometedor', () => {
    expect(nivelAnuncio({ inicio: hace(45), activo: true }, 1).nivel).toBe('ganador')
    expect(nivelAnuncio({ inicio: hace(20), activo: true }, 1).nivel).toBe('prometedor')
    expect(nivelAnuncio({ inicio: hace(3), activo: true }, 1).nivel).toBe('nuevo')
  })
  it('muchas versiones activas del mismo anunciante también cuentan', () => {
    expect(nivelAnuncio({ inicio: hace(2), activo: true }, 5).nivel).toBe('ganador')
    expect(nivelAnuncio({ inicio: hace(60), activo: false }, 9).nivel).toBe('nuevo')
  })
})
