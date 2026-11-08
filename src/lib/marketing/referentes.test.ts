import { describe, expect, it } from 'vitest'
import { lineaReferentes, motivoReferentes, referenteDeArchivo, referentesEnTexto } from './referentes'

const pieza499 = {   // como la del reclamo de Hawkay (2026-11-07): foto ajena, sin decirlo
  caption: 'Tu casa en Ecuador, aunque vivas lejos.\n\nComenta ECUADOR.',
  parametros: { motor: 'manual', alt_textos: ['Foto de Hawkay Glamping, Yambo. Texto: «Tu casa en Ecuador, aunque vivas lejos».'] },
}

describe('referentes', () => {
  it('la línea del caption nombra cada obra con su cuenta y dice que no es de 321', () => {
    expect(lineaReferentes([{ obra: 'La Aldea, Olón', cuenta: '@la.aldea.olon' }])).toBe('Referente: La Aldea, Olón (la.aldea.olon). No es una obra de 321.')
    expect(lineaReferentes([{ obra: 'Gas Plaza, Riobamba' }, { obra: 'Cabina Ayangue, Santa Elena' }])).toBe('Referente: Gas Plaza, Riobamba; Cabina Ayangue, Santa Elena. No son obras de 321.')
    expect(lineaReferentes([])).toBe('')
  })

  it('reconoce obras ajenas en los textos alternativos, y no las propias', () => {
    expect(referentesEnTexto('Foto de Gas Plaza, Riobamba. Texto…').map((o) => o.obra)).toEqual(['Gas Plaza, Riobamba'])
    expect(referentesEnTexto('Foto de CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias')).toEqual([])
    expect(referentesEnTexto('Fondo: Stellar Suite, cabina en contenedor frente al Chimborazo').map((o) => o.obra)).toEqual(['Stellar Suite, Chimborazo'])
  })

  it('bloquea una pieza con foto ajena sin marcar (el caso Hawkay)', () => {
    expect(motivoReferentes(pieza499)).toMatch(/Hawkay Glamping, Yambo.*no está marcada como referente/)
  })

  it('bloquea si falta la etiqueta visible, la línea del caption o una obra en esa línea', () => {
    const refs = [{ obra: 'La Aldea, Olón', cuenta: '@la.aldea.olon', etiqueta_visible: true }]
    const alt = ['Foto de La Aldea, Olón. Texto: «x».']
    expect(motivoReferentes({ caption: 'Hola', parametros: { alt_textos: alt, referentes: [{ ...refs[0], etiqueta_visible: false }] } })).toMatch(/referencia local/)
    expect(motivoReferentes({ caption: 'Hola', parametros: { alt_textos: alt, referentes: refs } })).toMatch(/le falta, al final, la línea/)
    expect(motivoReferentes({ caption: 'Hola\n\nReferente: La Aldea, Olón (la.aldea.olon). No es una obra de 321.\n#cargotectura', parametros: { alt_textos: alt, referentes: refs } })).toMatch(/al final del texto/)
    expect(motivoReferentes({ caption: 'Hola\n\nReferente: Gas Plaza, Riobamba. No es una obra de 321.', parametros: { alt_textos: alt, referentes: refs } })).toMatch(/no nombra La Aldea/)
    expect(motivoReferentes({ caption: 'Hola\n\nReferente: La Aldea, Olón (la.aldea.olon).', parametros: { alt_textos: alt, referentes: refs } })).toMatch(/no es una obra de 321/)
    expect(motivoReferentes({ caption: 'Hola\n\nReferente: La Aldea, Olón (@la.aldea.olon). No es una obra de 321.', parametros: { alt_textos: alt, referentes: refs } })).toMatch(/sin «@»/)
  })

  it('deja salir la pieza completa y la que es toda propia', () => {
    const refs = [{ obra: 'La Aldea, Olón', cuenta: '@la.aldea.olon', etiqueta_visible: true }]
    expect(motivoReferentes({ caption: `Hola\n\n${lineaReferentes(refs)}`, parametros: { alt_textos: ['Foto de La Aldea, Olón.'], referentes: refs } })).toBeNull()
    expect(motivoReferentes({ caption: 'Hola', parametros: { alt_textos: ['Foto de CBR. Byron Cujano, empresario, constructor y CEO de 321 Soluciones Inmobiliarias'], referentes: [] } })).toBeNull()
    expect(motivoReferentes({ caption: 'Reel sin fotos', parametros: {} })).toBeNull()
  })

  it('un archivo de la Biblioteca es referente salvo que esté marcado como propio', () => {
    expect(referenteDeArchivo({ tipo: 'archivo', nombre: 'Original obra · Muro', tags: ['original-obra'], contenido: { cuenta: 'constructum.es' } })).toEqual({ obra: 'Original obra · Muro', cuenta: '@constructum.es' })
    expect(referenteDeArchivo({ tipo: 'archivo', nombre: 'Byron en obra', tags: ['foto-byron'], contenido: {} })).toBeNull()
    expect(referenteDeArchivo({ tipo: 'archivo', nombre: 'Le Paysage', tags: [], contenido: {} })).toBeNull()
    expect(referenteDeArchivo({ tipo: 'estilo', nombre: 'Plantas', tags: [], contenido: {} })).toBeNull()
  })
})
