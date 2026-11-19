import { describe, expect, it } from 'vitest'
import { marcaDelDia, usuariosDe } from '../radar-explorar-web'

describe('radar por la web', () => {
  it('saca @usuarios y enlaces de Instagram, sin repetir, sin los conocidos ni rutas de Instagram', () => {
    const t = '1. @RyanSerhant\n2. @ryanserhant\n3. https://www.instagram.com/glennda.baker/\n4. @conocida\n5. instagram.com/reels/\ncorreo hola@empresa.com'
    expect(usuariosDe(t, new Set(['conocida']))).toEqual(['glennda.baker', 'ryanserhant'].sort((a, b) => t.toLowerCase().indexOf(a) - t.toLowerCase().indexOf(b)))
  })

  it('rota una marca por día entre las que tienen pilares', () => {
    const p = { B: [{ id: 'x', nombre: 'x', palabras: [] }], A: [{ id: 'y', nombre: 'y', palabras: [] }], C: [] }
    const d0 = marcaDelDia(p, 0), d1 = marcaDelDia(p, 864e5)
    expect(new Set([d0, d1])).toEqual(new Set(['A', 'B']))
    expect(marcaDelDia({}, 0)).toBeNull()
  })
})
