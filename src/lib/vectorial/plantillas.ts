// Plantillas SVG. Reglas de diseño (ver conocimiento.ts): una idea por pieza, una sola jerarquía (titular → precio → botón), nunca
// letras sobre la foto, texto solo dentro de la zona segura, contraste calculado, y si no cabe se achica la letra (nunca se corta).
// El carácter visual (paleta, tipografía, decoración, botón) lo da el `Look`, que replica los 10 estilos de las landings.
import { bloque, linea, ancho, partir, type TextoDibujado } from './texto'
import { contraste, luz, mezclar, sobre } from './color'
import type { Look } from './estilos'
import type { DatosAnuncio, Formato } from './tipos'

export { contraste, mezclar, sobre }

// ───────── pila vertical: reparte los elementos y los achica en bloque si no caben
interface Dibujo { svg: string; alto: number; despues: number }
type Item = (k: number, y: number) => Dibujo
function pila(items: Item[], y0: number, y1: number, alinea: 'arriba' | 'centro' = 'arriba') {
  const disponible = y1 - y0
  let k = 1
  const total = (kk: number) => items.reduce((s, it) => { const d = it(kk, 0); return s + d.alto + d.despues }, 0) - (items.length ? items[items.length - 1](kk, 0).despues : 0)
  while (total(k) > disponible && k > 0.5) k = Math.round(k * 0.94 * 100) / 100
  const usado = total(k)
  let y = alinea === 'centro' ? y0 + Math.max(0, (disponible - usado) / 2) : y0
  const partes: string[] = []
  for (const it of items) { const d = it(k, y); partes.push(d.svg); y += d.alto + d.despues }
  return { svg: partes.join(''), usado, k }
}
const deTexto = (t: TextoDibujado, despues: number): Dibujo => ({ svg: t.svg, alto: t.alto, despues })

export interface Entrada { f: Formato; look: Look; marca: string; d: DatosAnuncio; logo: string | null; foto: string | null }
const cap = (s: string | undefined, n: number) => (s || '').trim().slice(0, n)
const M = (look: Look, s: string) => (look.mayus ? s.toUpperCase() : s)

// ───────── fondo y decoración por estilo
function fondo(f: Formato, l: Look): string {
  const oscuro = mezclar(l.fondo, '#000000', luz(l.fondo) > 0.5 ? 0.06 : 0.3)
  const base = l.degradado
    ? `<defs><linearGradient id="fd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l.fondo}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient></defs><rect width="${f.w}" height="${f.h}" fill="url(#fd)"/>`
    : `<rect width="${f.w}" height="${f.h}" fill="${l.fondo}"/>`
  return base + decoracion(f, l)
}

function decoracion(f: Formato, l: Look): string {
  const { w, h } = f, a = l.acento, t = l.texto
  const top = f.seguroSup, bot = h - f.seguroInf
  switch (l.deco) {
    case 'circulos':
      return `<circle cx="${w * 0.92}" cy="${top + 140}" r="${w * 0.34}" fill="${a}" fill-opacity="0.13"/><circle cx="${w * 0.04}" cy="${bot - 60}" r="${w * 0.2}" fill="${a}" fill-opacity="0.09"/>`
    case 'aurora':
      return `<defs><radialGradient id="au1"><stop offset="0" stop-color="#7c3aed" stop-opacity=".62"/><stop offset="1" stop-color="#7c3aed" stop-opacity="0"/></radialGradient><radialGradient id="au2"><stop offset="0" stop-color="#ec4899" stop-opacity=".38"/><stop offset="1" stop-color="#ec4899" stop-opacity="0"/></radialGradient></defs>`
        + `<circle cx="${w * 0.92}" cy="${h * 0.08}" r="${w * 0.78}" fill="url(#au1)"/><circle cx="${w * 0.05}" cy="${h * 0.95}" r="${w * 0.62}" fill="url(#au2)"/>`
    case 'filetes': {
      const m = 34
      return `<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" fill="none" stroke="${a}" stroke-width="2.5"/><rect x="${m + 14}" y="${m + 14}" width="${w - 2 * m - 28}" height="${h - 2 * m - 28}" fill="none" stroke="${a}" stroke-width="1" stroke-opacity=".55"/>`
    }
    case 'rejilla': {
      let g = ''
      for (let x = 108; x < w; x += 108) g += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${t}" stroke-opacity=".06" stroke-width="1.5"/>`
      for (let y = 108; y < h; y += 108) g += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${t}" stroke-opacity=".06" stroke-width="1.5"/>`
      return g + `<rect x="0" y="0" width="${w}" height="14" fill="${a}"/>`
    }
    case 'bloques':
      return `<circle cx="${w * 0.9}" cy="${top + 120}" r="${w * 0.2}" fill="#ffd23f" stroke="${t}" stroke-width="6"/><rect x="${w * 0.84}" y="${bot - 150}" width="170" height="170" rx="22" fill="${a}" stroke="${t}" stroke-width="6" transform="rotate(12 ${w * 0.84 + 85} ${bot - 65})"/>`
    case 'papel':
      return `<defs><radialGradient id="pp" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#5b3a14" stop-opacity=".35"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#pp)"/>`
        + `<rect x="${w / 2 - 110}" y="${Math.max(10, top - 40)}" width="220" height="64" fill="#f3e3a8" fill-opacity=".88" transform="rotate(-3 ${w / 2} ${top})"/>`
    case 'terminal':
      return `<rect width="${w}" height="64" fill="${l.panel}"/><circle cx="46" cy="32" r="10" fill="#ff5f56"/><circle cx="82" cy="32" r="10" fill="#ffbd2e"/><circle cx="118" cy="32" r="10" fill="#27c93f"/>`
        + `<rect x="0" y="64" width="${w}" height="3" fill="${a}" fill-opacity=".7"/>`
    case 'tinta':
      return `<rect x="${f.margen}" y="${Math.max(24, top - 28)}" width="${w - 2 * f.margen}" height="9" fill="${t}"/><rect x="${f.margen}" y="${Math.max(24, top - 28) + 17}" width="${w - 2 * f.margen}" height="2" fill="${t}"/>`
        + `<rect x="${f.margen}" y="${h - Math.max(24, f.seguroInf - 24) - 2}" width="${w - 2 * f.margen}" height="2" fill="${t}"/>`
    case 'suizo':
      return `<rect x="${f.margen}" y="${Math.max(30, top - 26)}" width="${w - 2 * f.margen}" height="2" fill="${t}"/><rect x="${f.margen}" y="${Math.max(30, top - 26) - 14}" width="26" height="26" fill="${a}"/>`
        + `<rect x="${f.margen}" y="${h - Math.max(30, f.seguroInf - 26)}" width="${w - 2 * f.margen}" height="2" fill="${t}"/>`
    case 'hojas': {
      const hoja = (x: number, y: number, s: number, r: number, o: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="${a}" fill-opacity="${o}"><path d="M0 0 C 120 -40 240 40 260 190 C 120 230 10 150 0 0 Z"/></g>`
      return hoja(w * 0.78, bot - 330, 1.5, -10, 0.14) + hoja(w * 0.62, bot - 260, 1.0, 20, 0.1) + hoja(-60, top + 60, 1.1, 150, 0.09)
    }
  }
}

// ───────── piezas comunes
function chip(texto: string, l: Look, x: number, y: number, k: number): Dibujo {
  const prefijo = l.deco === 'terminal' ? '> ' : ''
  const txt = M(l, prefijo + texto)
  if (l.nota) { // nota adhesiva escrita a mano (Kraft)
    const tam = 46 * k, padX = 26 * k, alto = tam * 1.5
    const w = ancho(txt, l.nota, tam) + padX * 2
    const t = linea(txt, l.nota, tam, x + padX, y + (alto - tam) / 2 - tam * 0.1, l.texto)
    return { svg: `<g transform="rotate(-3 ${x} ${y + alto})"><rect x="${x}" y="${y}" width="${w}" height="${alto}" fill="#ffe66d" stroke="${l.texto}" stroke-width="2"/>${t.svg}</g>`, alto: alto + 6, despues: 26 * k }
  }
  const tam = 28 * k * (l.escala < 1 ? 0.9 : 1), padX = 26 * k, alto = tam * 1.9
  const w = ancho(txt, l.medio, tam) + padX * 2
  const rx = l.boton === 'pill' ? alto / 2 : l.boton === 'duro' ? 10 : 3
  const t = linea(txt, l.medio, tam, x + padX, y + (alto - tam) / 2 - tam * 0.04, sobre(l.acento))
  const borde = l.boton === 'duro' ? ` stroke="${l.texto}" stroke-width="4"` : ''
  return { svg: `<rect x="${x}" y="${y}" width="${w}" height="${alto}" rx="${rx}" fill="${l.acento}"${borde}/>${t.svg}`, alto, despues: 26 * k }
}

function boton(texto: string, l: Look, f: Formato, yBase: number) {
  const tam = 40 * (l.escala < 1 ? 0.88 : l.escala > 1.1 ? 1.08 : 1), alto = 100, padX = 56
  const txt = M(l, texto)
  const w = Math.min(f.w - 2 * f.margen - 12, ancho(txt, l.medio, tam) + padX * 2 + 56)
  const y = yBase - alto, x = f.margen
  const colorTxt = l.boton === 'linea' ? l.acento : sobre(l.acento)
  const t = linea(txt, l.medio, tam, x + padX, y + (alto - tam) / 2 - 3, colorTxt)
  const fx = x + w - 70, fy = y + alto / 2
  const flecha = `<path d="M${fx} ${fy} h34 m-14 -14 l14 14 l-14 14" fill="none" stroke="${colorTxt}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  let caja: string
  if (l.boton === 'pill') caja = `<rect x="${x}" y="${y}" width="${w}" height="${alto}" rx="${alto / 2}" fill="${l.acento}"/>`
  else if (l.boton === 'cuadrado') caja = `<rect x="${x}" y="${y}" width="${w}" height="${alto}" rx="6" fill="${l.acento}"/>`
  else if (l.boton === 'linea') caja = `<rect x="${x}" y="${y}" width="${w}" height="${alto}" fill="none" stroke="${l.acento}" stroke-width="3"/>`
  else caja = `<rect x="${x + 10}" y="${y + 10}" width="${w}" height="${alto}" rx="14" fill="${l.texto}"/><rect x="${x}" y="${y}" width="${w}" height="${alto}" rx="14" fill="${l.acento}" stroke="${l.texto}" stroke-width="5"/>`
  return { svg: caja + t.svg + flecha, alto, arriba: y }
}

function marcaTop(marca: string, l: Look, f: Formato, logo: string | null, k: number): Item {
  return (kk, y) => {
    if (logo) {
      const h = 64 * kk
      return { svg: `<image href="${logo}" x="${f.margen}" y="${y}" height="${h}" width="${h * 4}" preserveAspectRatio="xMinYMid meet"/>`, alto: h, despues: 34 * k }
    }
    const tam = 30 * kk * (l.escala < 1 ? 0.9 : 1)
    return { svg: linea(marca.toUpperCase(), l.medio, tam, f.margen, y, l.acento).svg, alto: tam, despues: 34 * k }
  }
}

function precioFila(d: DatosAnuncio, l: Look, f: Formato, tamBase: number): Item | null {
  if (!d.precio) return null
  return (k, y) => {
    const tam = tamBase * k * Math.min(l.escala, 1.05)
    const p = linea(d.precio!, l.titulo, tam, f.margen, y, l.acento)
    let svg = p.svg
    const xDer = f.margen + p.ancho + 34
    const libre = f.w - f.margen - xDer
    if (d.precio_antes && libre > 120) {
      const a = linea(d.precio_antes, l.cuerpo, tam * 0.36, xDer, y + tam * 0.1, l.texto)
      svg += `<g opacity=".62">${a.svg}</g><rect x="${xDer}" y="${y + tam * 0.1 + tam * 0.36 * 0.55}" width="${a.ancho}" height="4" fill="${l.texto}" opacity=".62"/>`
    }
    if (d.nota_precio && libre > 160) {
      svg += bloque({ x: xDer, y: y + tam * 0.1 + tam * 0.36 * 1.35, ancho: libre, texto: d.nota_precio, fuente: l.cuerpo, tam: 27 * k, color: l.texto, opacidad: 0.78, maxLineas: 2 }).svg
    }
    return { svg, alto: tam * 1.08, despues: 34 * k }
  }
}

const meta = (d: DatosAnuncio) => [d.fecha, d.lugar].filter(Boolean).join('  ·  ')
const titulo = (l: Look, x: number, anchoCaja: number, texto: string, tam: number, max: number, inter = 1.08): Item => (k, y) =>
  deTexto(bloque({ x, y, ancho: anchoCaja, texto: M(l, texto), fuente: l.titulo, tam: tam * l.escala * k, color: l.texto, maxLineas: max, interlineado: inter * (l.mayus ? 0.96 : 1) }), 30 * k)

// La foto entra COMPLETA (regla de Byron, 2026-10-22: nada se corta): encima de ella misma ampliada y desenfocada, como Instagram.
const fotoCompleta = (foto: string, w: number, h: number) =>
  `<clipPath id="cf"><rect width="${w}" height="${h}"/></clipPath><filter id="bl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${Math.round(Math.max(w, h) / 38)}"/></filter>` +
  `<g clip-path="url(#cf)"><image href="${foto}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" filter="url(#bl)"/><rect width="${w}" height="${h}" fill="#0c0c0e" fill-opacity=".32"/><image href="${foto}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/></g>`

// ───────── plantillas
function oferta({ f, look: l, marca, d, logo, foto }: Entrada): string {
  const cw = f.w - 2 * f.margen
  const fotoH = Math.round(f.h * (f.id === 'historia' ? 0.4 : f.id === 'vertical' ? 0.44 : 0.46))
  const imagen = foto
    ? `${fotoCompleta(foto, f.w, fotoH)}`
    : `<rect width="${f.w}" height="${fotoH}" fill="${mezclar(l.fondo, l.acento, 0.45)}"/><circle cx="${f.w * 0.78}" cy="${fotoH * 0.4}" r="${fotoH * 0.46}" fill="${l.acento}" fill-opacity=".35"/><circle cx="${f.w * 0.18}" cy="${fotoH * 0.85}" r="${fotoH * 0.3}" fill="#fff" fill-opacity=".08"/>`
  const S = f.id === 'historia' ? 1.16 : 1 // la historia es más alta: se aprovecha el espacio con letra más grande
  const filete = `<rect x="0" y="${fotoH}" width="${f.w}" height="${l.boton === 'duro' ? 14 : 10}" fill="${l.boton === 'duro' ? l.texto : l.acento}"/>`
  const bot = d.cta ? boton(cap(d.cta, 40), l, f, f.h - f.seguroInf) : null
  const items: (Item | null)[] = [
    marcaTop(marca, l, f, logo, 1),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), l, f.margen, y, k) : null,
    titulo(l, f.margen, cw, cap(d.titular, 110), 76 * S, 3),
    d.subtitulo ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.subtitulo, 140), fuente: l.cuerpo, tam: 34 * S * k * Math.min(l.escala, 1), color: l.texto, opacidad: 0.86, maxLineas: 2 }), 28 * k) : null,
    precioFila(d, l, f, 128 * S),
    meta(d) ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(meta(d), 90), fuente: l.medio, tam: 32 * S * k * Math.min(l.escala, 1), color: l.texto, maxLineas: 1 }), 0) : null,
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], fotoH + 44, bot ? bot.arriba - 30 : f.h - f.seguroInf)
  return fondo(f, l) + imagen + filete + cuerpo.svg + (bot ? bot.svg : '')
}

function titular({ f, look: l, marca, d, logo }: Entrada): string {
  const cw = f.w - 2 * f.margen
  const bot = d.cta ? boton(cap(d.cta, 40), l, f, f.h - f.seguroInf) : null
  const items: (Item | null)[] = [
    marcaTop(marca, l, f, logo, 1.4),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), l, f.margen, y, k) : null,
    titulo(l, f.margen, cw, cap(d.titular, 120), 118, 5, 1.04),
    d.subtitulo ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.subtitulo, 160), fuente: l.cuerpo, tam: 40 * k * Math.min(l.escala, 1), color: l.texto, opacidad: 0.88, maxLineas: 3 }), 38 * k) : null,
    precioFila(d, l, f, 96),
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], f.seguroSup + 20, bot ? bot.arriba - 40 : f.h - f.seguroInf, 'centro')
  return fondo(f, l) + cuerpo.svg + (bot ? bot.svg : '')
}

function cifra({ f, look: l, marca, d, logo }: Entrada): string {
  if (!d.fuente_dato?.trim()) throw new Error('La cifra necesita su fuente: di de dónde sale el dato (regla F). Sin fuente no se genera.')
  if (!d.cifra?.trim()) throw new Error('Falta la cifra')
  const cw = f.w - 2 * f.margen
  const bot = d.cta ? boton(cap(d.cta, 40), l, f, f.h - f.seguroInf - 46) : null
  const fuenteTxt = bloque({ x: f.margen, y: f.h - f.seguroInf - 34, ancho: cw, texto: `Fuente: ${cap(d.fuente_dato, 140)}`, fuente: l.cuerpo, tam: 24 * Math.min(l.escala, 1), color: l.texto, opacidad: 0.62, maxLineas: 2 })
  let tamCifra = (f.id === 'historia' ? 400 : 330) * Math.min(l.escala, 1.1)
  while (ancho(cap(d.cifra, 14), l.titulo, tamCifra) > cw && tamCifra > 80) tamCifra *= 0.95
  const items: (Item | null)[] = [
    marcaTop(marca, l, f, logo, 1.2),
    d.titular ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: M(l, cap(d.titular, 80)), fuente: l.medio, tam: 38 * k * Math.min(l.escala, 1), color: l.texto, opacidad: 0.9, maxLineas: 2 }), 20 * k) : null,
    (k, y) => ({ svg: linea(cap(d.cifra, 14), l.titulo, tamCifra * k, f.margen, y, l.acento).svg, alto: tamCifra * k * 0.88, despues: 46 * k }),
    d.cifra_texto ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.cifra_texto, 170), fuente: l.medio, tam: 50 * k * Math.min(l.escala, 1), color: l.texto, maxLineas: 4, interlineado: 1.14 }), 0) : null,
  ]
  const tope = (bot ? bot.arriba : f.h - f.seguroInf - 60) - 106 // deja aire para el botón y la fuente
  const cuerpo = pila(items.filter(Boolean) as Item[], f.seguroSup + 20, tope, 'centro')
  return fondo(f, l) + cuerpo.svg + (bot ? bot.svg : '') + fuenteTxt.svg
}

function lista({ f, look: l, marca, d, logo }: Entrada): string {
  const cw = f.w - 2 * f.margen
  const puntos = (d.puntos || []).map((p) => cap(p, 90)).filter(Boolean).slice(0, 4)
  if (!puntos.length) throw new Error('Escribe al menos un punto para la lista')
  const bot = d.cta ? boton(cap(d.cta, 40), l, f, f.h - f.seguroInf) : null
  const esc = Math.min(l.escala, 1)
  const filaPunto = (txt: string, i: number): Item => (k, y) => {
    const dia = 68 * k
    const una = partir(txt, l.medio, 40 * k * esc, cw - dia - 28).length === 1
    const tx = bloque({ x: f.margen + dia + 28, y: y + (una ? (dia - 40 * k * esc) / 2 - 2 : dia * 0.04), ancho: cw - dia - 28, texto: txt, fuente: l.medio, tam: 40 * k * esc, color: l.texto, maxLineas: 2, interlineado: 1.12 })
    const lineaBorde = l.boton === 'linea'
    const numColor = lineaBorde ? l.acento : sobre(l.acento)
    const num = linea(String(i + 1), l.titulo, 38 * k * esc, f.margen, y + dia * 0.5 - 38 * k * esc * 0.5, numColor, 'centro', dia)
    const forma = l.boton === 'cuadrado' || lineaBorde
      ? `<rect x="${f.margen}" y="${y}" width="${dia}" height="${dia}" rx="${lineaBorde ? 0 : 8}" fill="${lineaBorde ? 'none' : l.acento}"${lineaBorde ? ` stroke="${l.acento}" stroke-width="3"` : ''}/>`
      : `<circle cx="${f.margen + dia / 2}" cy="${y + dia / 2}" r="${dia / 2}" fill="${l.acento}"${l.boton === 'duro' ? ` stroke="${l.texto}" stroke-width="4"` : ''}/>`
    return { svg: forma + num.svg + tx.svg, alto: Math.max(dia, tx.alto + dia * 0.1), despues: 34 * k }
  }
  const items: (Item | null)[] = [
    marcaTop(marca, l, f, logo, 1.2),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), l, f.margen, y, k) : null,
    titulo(l, f.margen, cw, cap(d.titular, 100), 78, 3, 1.06),
    ...puntos.map(filaPunto),
    d.precio ? (k, y) => { const p = linea(d.precio!, l.titulo, 78 * k * Math.min(l.escala, 1.05), f.margen, y + 12 * k, l.acento); const n = d.nota_precio ? linea(cap(d.nota_precio, 50), l.cuerpo, 28 * k * esc, f.margen + p.ancho + 24, y + 12 * k + 78 * k * 0.5, l.texto) : null; return { svg: p.svg + (n ? `<g opacity=".78">${n.svg}</g>` : ''), alto: 78 * k, despues: 0 } } : null,
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], f.seguroSup + 20, bot ? bot.arriba - 36 : f.h - f.seguroInf, 'centro')
  return fondo(f, l) + cuerpo.svg + (bot ? bot.svg : '')
}

/** Portada de ebook: con foto, la foto ocupa la mitad superior (sin letras encima); sin foto, el título manda sobre el fondo del estilo.
 *  `etiqueta` = tipo de ebook («Guía gratuita»), `lugar` = autor o autora. */
function portada({ f, look: l, marca, d, logo, foto }: Entrada): string {
  const cw = f.w - 2 * f.margen
  const fotoH = foto ? Math.round(f.h * 0.5) : 0
  const imagen = foto
    ? `${fotoCompleta(foto, f.w, fotoH)}<rect x="0" y="${fotoH}" width="${f.w}" height="${l.boton === 'duro' ? 14 : 10}" fill="${l.boton === 'duro' ? l.texto : l.acento}"/>`
    : ''
  const autor = d.lugar ? bloque({ x: f.margen, y: f.h - f.seguroInf - 46, ancho: cw, texto: M(l, cap(d.lugar, 80)), fuente: l.medio, tam: 34 * Math.min(l.escala, 1), color: l.texto, maxLineas: 1 }) : null
  const barra = d.lugar ? `<rect x="${f.margen}" y="${f.h - f.seguroInf - 76}" width="90" height="6" fill="${l.acento}"/>` : ''
  const items: (Item | null)[] = [
    marcaTop(marca, l, f, logo, 1.2),
    d.etiqueta ? (k, y) => chip(cap(d.etiqueta, 28), l, f.margen, y, k) : null,
    titulo(l, f.margen, cw, cap(d.titular, 120), foto ? 96 : 120, 5, 1.04),
    d.subtitulo ? (k, y) => deTexto(bloque({ x: f.margen, y, ancho: cw, texto: cap(d.subtitulo, 180), fuente: l.cuerpo, tam: 40 * k * Math.min(l.escala, 1), color: l.texto, opacidad: 0.88, maxLineas: 4 }), 0) : null,
  ]
  const cuerpo = pila(items.filter(Boolean) as Item[], fotoH ? fotoH + 50 : f.seguroSup + 20, f.h - f.seguroInf - (d.lugar ? 110 : 20), foto ? 'arriba' : 'centro')
  return fondo(f, l) + imagen + cuerpo.svg + barra + (autor ? autor.svg : '')
}

export const DIBUJAR: Record<'oferta' | 'titular' | 'cifra' | 'lista' | 'portada', (e: Entrada) => string> = { oferta, titular, cifra, lista, portada }
