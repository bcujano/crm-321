import { describe, expect, it } from 'vitest'
import { etiquetaPersona, extraerRefPersonal, nombreDeRed, refPersonal, whatsappConCodigos } from '@/lib/redes-lead'
import { extraerCodigo } from '@/lib/marketing/atribucion'

describe('código personal de quien comentó', () => {
  it('tiene la forma IG-XXXXXX y se lee de vuelta', () => {
    const r = refPersonal('instagram')
    expect(r).toMatch(/^IG-[2-9A-HJKMNP-Z]{6}$/)
    expect(extraerRefPersonal(`BLACK (Ref: C-YHJZ · ${r})`)).toBe(r)
    expect(refPersonal('facebook')).toMatch(/^FB-/)
  })
  it('va dentro del (Ref: …) del WhatsApp y no rompe el código de la pieza', () => {
    const dm = whatsappConCodigos('Escríbenos 👉 https://wa.me/593963970078?text=BLACK%20(Ref%3A%20C-YHJZ)', 'C-YHJZ', 'IG-7KQ2MX')
    const texto = new URL(dm.split('👉 ')[1]).searchParams.get('text')
    expect(texto).toBe('BLACK (Ref: C-YHJZ · IG-7KQ2MX)')
    expect(extraerCodigo(texto)).toBe('C-YHJZ')
    expect(extraerRefPersonal(texto)).toBe('IG-7KQ2MX')
  })
  it('un WhatsApp sin texto recibe uno con el código', () => {
    const dm = whatsappConCodigos('https://wa.me/593963970078', null, 'FB-ABCDEF')
    expect(new URL(dm).searchParams.get('text')).toContain('(Ref: FB-ABCDEF)')
  })
  it('otros enlaces no se tocan', () => {
    expect(whatsappConCodigos('Calcula aquí: https://crm.321archlab.com/cargotectura?utm_content=C-YHJZ', 'C-YHJZ', 'IG-7KQ2MX')).toBe('Calcula aquí: https://crm.321archlab.com/cargotectura?utm_content=C-YHJZ')
  })
  it('nombre y etiqueta de la persona', () => {
    expect(nombreDeRed('instagram', 'ana.arq')).toBe('@ana.arq')
    expect(nombreDeRed('facebook', 'Ana Pérez')).toBe('Ana Pérez')
    expect(etiquetaPersona('instagram', '178', 'ana')).toBe('ig:178')
    expect(etiquetaPersona('facebook', null, 'Ana')).toBe('fb:@Ana')
  })
})

describe('enlace sin https', () => {
  it('«wa.me/…» de los textos por defecto también lleva el código', () => {
    const dm = whatsappConCodigos('escríbenos por WhatsApp: wa.me/593963970078', null, 'IG-7KQ2MX')
    expect(dm).toMatch(/^escríbenos por WhatsApp: https:\/\/wa\.me\/593963970078\?text=/)
    expect(extraerRefPersonal(decodeURIComponent(dm))).toBe('IG-7KQ2MX')
  })
})

describe('el enlace roto de hoy queda bien', () => {
  it('dos «?text=» → el texto de la pieza con un solo (Ref: pieza · persona)', () => {
    const roto = '👉 https://wa.me/593963970078?text=Hola%2C%20vi%20tu%20contenido%20y%20quiero%20informaci%C3%B3n%20(Ref%3A%20C-YHJZ)?text=BLACK'
    const dm = whatsappConCodigos(roto, 'C-YHJZ', 'IG-7KQ2MX')
    expect(new URL(dm.slice(3)).searchParams.get('text')).toBe('BLACK (Ref: C-YHJZ · IG-7KQ2MX)')
    expect(new URL(whatsappConCodigos('https://wa.me/593963970078?text=BLACK', 'C-YHJZ', 'IG-7KQ2MX')).searchParams.get('text')).toBe('BLACK (Ref: C-YHJZ · IG-7KQ2MX)')
  })
})
