// Plantillas SVG. Reglas de diseño (ver conocimiento.ts): una idea por pieza, una sola jerarquía (titular → precio → botón), nunca
// letras sobre la foto, texto solo dentro de la zona segura, contraste calculado, y si no cabe se achica la letra (nunca se corta).
import { bloque, linea, ancho, partir, type FuenteId, type TextoDibujado } from './texto'
import type { DatosAnuncio, Formato, MarcaVec, PlantillaId, Tipografias } from './tipos'

import { contraste, mezclar, sobre } from './color'
export { contraste, mezclar, sobre }

export function tipografias(m: MarcaVec): Tipografias {
  if (m.tipografia === 'fraunces') return { titulo: 'fraunces-bold', medio: 'fraunces', cuerpo: 'inter' }
  if (m.tipografia === 'grotesk') return { titulo: 'grotesk', medio: 'grotesk-medium', cuerpo: 'inter' }
  return { titulo: 'inter-bold', medio: 'inter-semi', cuerpo: 'inter' }
}

// ───────── pila vertical: reparte los elementos y los achica en bloque si no caben
interface Dibujo { svg: string; alto: number; despues: number }
type Item = (k: number, y: number) => Dibujo
function pila(items: Item[], y0: number, y1: number, alinea: 'arriba' | 'centro' = 'arriba') {
  const disponible = y1 - y0
  let k = 1
  const total = (kk: number) => items.reduce((s, it) => { const d = it(kk, 0); return s + d.alto + d.despues }, 0) - (items.length ? items[items.length - 1](k, 0).despues : 0)
  while (total(k) > disponible && k > 0.5) k = Math.round(k * 0.94 * 100) / 100
  const usado = total(k)
  let y = alinea === 'centro' ? y0 + Math.max(0, (disponible - usado) / 2) : y0
  const partes: string[] = []
  for (const it of items) { const d = it(k, y); partes.push(d.svg); y += d.alto + d.despues }
  return { svg: partes.join(''), usado, k }
}
const deTexto = (t: TextoDibujado, despues: number): Dibujo => ({ svg: t.svg, alto: t.alto, despues })

// ───────── piezas comunes
function fondo(f: Formato, m: MarcaVec, extra = '') {
  const oscuro = mezclar(m.fondo, '#000000', 0.28)
  return `<defs><linearGradient id="fd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.fondo}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient></defs>`
    + `<rect width="${f.w}" height="${f.h}" fill="url(#fd)"/>${extra}`
}
const decoracion = (f: Formato, m: MarcaVec) =>
  `<circle cx="${f.w * 0.92}" cy="${f.seguroSup + 140}" r="${f.w * 0.34}" fill="${m.acento}" fill-opacity="0.13"/>`
  + `<circle cx="${f.w * 0.04}" cy="${f.h - f.seguroInf - 60}" r="${f.w * 0.2}" fill="${m.acento}" fill-opacity="0.09"/>`

function chip(texto: string, m: MarcaVec, t: Tipografias, x: number, y: number, k: number): Dibujo {
  const tam = 28 * k, padX = 26 * k, alto = tam * 1.9
  const w = ancho(texto, t.medio, tam) + padX * 2
  const l = linea(texto, t.medio, tam, x + padX, y + (alto - tam * 1.0) / 2 - tam * 0.04, sobre(m.acento))
  return { svg: `<rect x="${x}" y="${y}" width="${w}" height="${alto}" rx="${alto / 2}" fill="${m.acento}"/>${l.svg}`, alto, despues: 26 * k }
}

function boton(texto: string, m: MarcaVec, t: Tipografias, f: Formato, yBase: number) {
  const tam = 40, alto = 100, padX = 56
  const w = Math.min(f.w - 2 * f.margen, ancho(texto, t.medio, tam) + padX * 2 + 56)
  const y = yBase - alto
  const l = linea(texto, t.medio, tam, f.margen + padX, y + (alto - tam) / 2 - 3, sobre(m.acento))
  // flecha vectorial
  const fx = f.margen + w - 70, fy = y + alto / 2, c = sobre(m.acento)
  const flecha = `<path d="M${fx} ${fy} h34 m-14 -14 l14 14 l-14 14" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  return { svg: `<rect x="${f.margen}" y="${y}" width="${w}" height="${alto}" rx="${alto / 2}" fill="${m.acento}"/>${l.svg}${flecha}`, alto, arriba: y }
}

function marcaTop(m: MarcaVec, t: Tipografias, f: Formato, logo: string | null, k: number): Item {
  return (kk, y) => {
    if (logo) {
      const h = 64 * kk
      return { svg: `<image href="${logo}" x="${f.margen}" y="${y}" height="${h}" width="${h * 4}" preserveAspectRatio="xMinYMid meet"/>`, alto: h, despues: 34 * k }
    }
    const l = linea(m.nombre.toUpperCase(), t.medio, 30 * kk, f.margen, y, m.acento)
    return { svg: l.svg, alto: 30 * kk, despues: 34 * k }
  }
}

function precioFila(d: DatosAnuncio, m: MarcaVec, t: Tipografias, f: Formato, tamBase: number): Item | null {
  if (!d.precio) return null
  return (k, y) => {
    const tam = tamBase * k
    const p = linea(d.precio!, t.titulo, tam, f.margen, y, m.acento)
    let svg = p.svg
    const xDer = f.margen + p.ancho + 34
    const libre = f.w - f.margen - xDer
    if (d.precio_antes && libre > 120) {
      const a = linea(d.precio_antes, t.cuerpo, tam * 0.36, xDer, y + tam * 0.1, m.texto)
      svg += `<g fill-opacity=".62" opacity=".62">${a.svg}</g><rect x="${xDer}" y="${y + tam * 0.1 + tam * 0.36 * 0.55}" width="${a.ancho}" height="4" fill="${m.texto}" opacity=".62"/>`
    }
    if (d.nota_precio && libre > 160) {
      const n = bloque({ x: xDer, y: y + tam * 0.1 + tam * 0.36 * 1.35, ancho: libre, texto: d.nota_precio, fuente: t.cuerpo, tam: 27 * k, color: m.texto, opacidad: 0.78, maxLineas: 2 })
      svg += n.svg
    }
    return { svg, alto: tam * 1.08, despues: 34 * k }
  }
}

const meta = (d: DatosAnuncio) => [d.fecha, d.lugar].filter(Boolean).join('  ·  ')

// ───────── plantillas
export interface Entrada { f: Formato; m: MarcaVec; d: DatosAnuncio; logo: string | null; foto: string | null }
const cap = (s: string | undefined, n: number) => (s || '').trim().slice(0, n)

function oferta({ f, m, d, logo, foto }: Entrada): string {
  const t = tipografias(m)
  const fotoH = Math.round(f.h * (f.id === 'historia' ? 0.4 : f.id === 'vertical' ? 0.44 : 0.46))
  const imagen = foto
    ? `<clipPath id="cf"><rect width="${f.w}" height="${fotoH}"/></clipPath><image href="${foto}" width="${f.w}" height="${fotoH}" preserveAspectRatio="xMidYMin slice" clip-path="url(#cf)"/>`
    : `<rect width="${f.w}" height="${fotoH}" fill="${mezclar(m.fondo, m.acento, 0.45)}"/><circle cx="${f.w * 0.78}" cy="${fotoH * 0.4}" r="${fotoH * 0.46}" fill="${m.acento}" fill-opacity=".35"/><circle cx="${f.w * 0.18}" cy="${fotoH * 0.85}" r="${fotoH * 0.3}" fill="#fff" fill-opacity=".08"/>`
  const S = f.id === 'historia' ? 1.16 : 1 // la historia es más alta: se aprovecha el espacio con letra más grande
  const filete = `<rect x="0" y="${fotoH}" width="${f.w}" height="10" fill="${m.acento}"/>`
  const bot = d.cta ? boton(cap(d.cta, 40), m, t, f, f.h - f.seguroInf) : null
  const items: (Item | null)[] = [
    marcaTop(m, t, f, logo, 1),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), m, t, f.margen, y, k) : null,
    (k, y) => deTexto(bloque({ x: f.margen, y, ancho: f.w - 2 * f.margen, texto: cap(d.titular, 110), fuente: t.titulo, tam: 76 * S * k, color: m.texto, maxLineas: 3, interlineado: 1.08 }), 30 * k),
    d.subtitulo ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: f.w - 2 * f.margen, texto: cap(d.subtitulo, 140), fuente: t.cuerpo, tam: 34 * S * k, color: m.texto, opacidad: 0.86, maxLineas: 2 }), 28 * k) : null,
    precioFila(d, m, t, f, 128 * S),
    meta(d) ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: f.w - 2 * f.margen, texto: cap(meta(d), 90), fuente: t.medio, tam: 32 * S * k, color: m.texto, maxLineas: 1 }), 0) : null,
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], fotoH + 44, (bot ? bot.arriba - 30 : f.h - f.seguroInf))
  return fondo(f, m) + imagen + filete + cuerpo.svg + (bot ? bot.svg : '')
}

function titular({ f, m, d, logo }: Entrada): string {
  const t = tipografias(m)
  const bot = d.cta ? boton(cap(d.cta, 40), m, t, f, f.h - f.seguroInf) : null
  const items: (Item | null)[] = [
    marcaTop(m, t, f, logo, 1.4),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), m, t, f.margen, y, k) : null,
    (k, y) => deTexto(bloque({ x: f.margen, y, ancho: f.w - 2 * f.margen, texto: cap(d.titular, 120), fuente: t.titulo, tam: 118 * k, color: m.texto, maxLineas: 5, interlineado: 1.04 }), 34 * k),
    d.subtitulo ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: f.w - 2 * f.margen, texto: cap(d.subtitulo, 160), fuente: t.cuerpo, tam: 40 * k, color: m.texto, opacidad: 0.88, maxLineas: 3 }), 38 * k) : null,
    precioFila(d, m, t, f, 96),
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], f.seguroSup + 20, (bot ? bot.arriba - 40 : f.h - f.seguroInf), 'centro')
  return fondo(f, m, decoracion(f, m)) + cuerpo.svg + (bot ? bot.svg : '')
}

function cifra({ f, m, d, logo }: Entrada): string {
  const t = tipografias(m)
  if (!d.fuente_dato?.trim()) throw new Error('La cifra necesita su fuente: di de dónde sale el dato (regla F). Sin fuente no se genera.')
  if (!d.cifra?.trim()) throw new Error('Falta la cifra')
  const cw = f.w - 2 * f.margen
  const bot = d.cta ? boton(cap(d.cta, 40), m, t, f, f.h - f.seguroInf - 46) : null
  const fuenteTxt = bloque({ x: f.margen, y: f.h - f.seguroInf - 34, ancho: cw, texto: `Fuente: ${cap(d.fuente_dato, 140)}`, fuente: t.cuerpo, tam: 24, color: m.texto, opacidad: 0.62, maxLineas: 2 })
  let tamCifra = f.id === 'historia' ? 400 : 330
  while (ancho(cap(d.cifra, 14), t.titulo, tamCifra) > cw && tamCifra > 80) tamCifra *= 0.95
  const items: (Item | null)[] = [
    marcaTop(m, t, f, logo, 1.2),
    d.titular ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.titular, 80), fuente: t.medio, tam: 38 * k, color: m.texto, opacidad: 0.9, maxLineas: 2 }), 20 * k) : null,
    (k, y) => { const l = linea(cap(d.cifra, 14), t.titulo, tamCifra * k, f.margen, y, m.acento); return { svg: l.svg, alto: tamCifra * k * 0.88, despues: 46 * k } },
    d.cifra_texto ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.cifra_texto, 170), fuente: t.medio, tam: 50 * k, color: m.texto, maxLineas: 4, interlineado: 1.14 }), 0) : null,
  ]
  const tope = (bot ? bot.arriba : f.h - f.seguroInf - 60) - 106 // deja aire para el botón y la fuente
  const cuerpo = pila(items.filter(Boolean) as Item[], f.seguroSup + 20, tope, 'centro')
  return fondo(f, m, decoracion(f, m)) + cuerpo.svg + (bot ? bot.svg : '') + fuenteTxt.svg
}

function lista({ f, m, d, logo }: Entrada): string {
  const t = tipografias(m)
  const cw = f.w - 2 * f.margen
  const puntos = (d.puntos || []).map((p) => cap(p, 90)).filter(Boolean).slice(0, 4)
  if (!puntos.length) throw new Error('Escribe al menos un punto para la lista')
  const bot = d.cta ? boton(cap(d.cta, 40), m, t, f, f.h - f.seguroInf) : null
  const filaPunto = (txt: string, i: number): Item => (k, y) => {
    const dia = 68 * k
    const una = partir(txt, t.medio, 40 * k, cw - dia - 28).length === 1
    const tx = bloque({ x: f.margen + dia + 28, y: y + (una ? (dia - 40 * k) / 2 - 2 : dia * 0.04), ancho: cw - dia - 28, texto: txt, fuente: t.medio, tam: 40 * k, color: m.texto, maxLineas: 2, interlineado: 1.12 })
    const num = linea(String(i + 1), t.titulo, 38 * k, f.margen, y + dia * 0.5 - 38 * k * 0.5, sobre(m.acento), 'centro', dia)
    const alto = Math.max(dia, tx.alto + dia * 0.1)
    return { svg: `<circle cx="${f.margen + dia / 2}" cy="${y + dia / 2}" r="${dia / 2}" fill="${m.acento}"/>${num.svg}${tx.svg}`, alto, despues: 34 * k }
  }
  const items: (Item | null)[] = [
    marcaTop(m, t, f, logo, 1.2),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), m, t, f.margen, y, k) : null,
    (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.titular, 100), fuente: t.titulo, tam: 78 * k, color: m.texto, maxLineas: 3, interlineado: 1.06 }), 44 * k),
    ...puntos.map(filaPunto),
    d.precio ? (k, y) => { const p = linea(d.precio!, t.titulo, 78 * k, f.margen, y + 12 * k, m.acento); const n = d.nota_precio ? linea(cap(d.nota_precio, 50), t.cuerpo, 28 * k, f.margen + p.ancho + 24, y + 12 * k + 78 * k * 0.5, m.texto) : null; return { svg: p.svg + (n ? `<g opacity=".78">${n.svg}</g>` : ''), alto: 78 * k, despues: 0 } } : null,
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], f.seguroSup + 20, (bot ? bot.arriba - 36 : f.h - f.seguroInf), 'centro')
  return fondo(f, m, decoracion(f, m)) + cuerpo.svg + (bot ? bot.svg : '')
}

export const DIBUJAR: Record<PlantillaId, (e: Entrada) => string> = { oferta, titular, cifra, lista }
export type { FuenteId }
