// Texto vectorial: cada letra se dibuja como trazado (path) con las tipografías de `fuentes/`, así el SVG se ve igual en cualquier
// lugar (Meta, Illustrator, Canva) sin depender de tipografías instaladas, y la medición para partir líneas es exacta.
import fs from 'node:fs'
import path from 'node:path'
import * as opentype from 'opentype.js'

export type FuenteId = 'inter' | 'inter-semi' | 'inter-bold' | 'fraunces' | 'fraunces-bold' | 'grotesk' | 'grotesk-medium'
  | 'anton' | 'cormorant' | 'cormorant-bold' | 'plex' | 'plex-bold' | 'bricolage' | 'bricolage-bold' | 'caveat' | 'courier' | 'courier-bold' | 'mono' | 'mono-bold' | 'newsreader' | 'newsreader-bold'

const ARCHIVOS: Record<FuenteId, string> = {
  inter: 'Inter_400Regular.ttf', 'inter-semi': 'Inter_600SemiBold.ttf', 'inter-bold': 'Inter_800ExtraBold.ttf',
  fraunces: 'Fraunces_600SemiBold.ttf', 'fraunces-bold': 'Fraunces_800ExtraBold.ttf',
  grotesk: 'SpaceGrotesk_700Bold.ttf', 'grotesk-medium': 'SpaceGrotesk_500Medium.ttf',
  // Las de las 10 landings de Academy (docs/14-diseno-landings.md §2d): las piezas siguen la misma línea gráfica.
  anton: 'Anton_400Regular.ttf', cormorant: 'CormorantGaramond_500Medium.ttf', 'cormorant-bold': 'CormorantGaramond_700Bold.ttf',
  plex: 'IBMPlexSans_500Medium.ttf', 'plex-bold': 'IBMPlexSans_700Bold.ttf', bricolage: 'BricolageGrotesque_500Medium.ttf', 'bricolage-bold': 'BricolageGrotesque_800ExtraBold.ttf',
  caveat: 'Caveat_700Bold.ttf', courier: 'CourierPrime_400Regular.ttf', 'courier-bold': 'CourierPrime_700Bold.ttf',
  mono: 'JetBrainsMono_400Regular.ttf', 'mono-bold': 'JetBrainsMono_700Bold.ttf', newsreader: 'Newsreader_400Regular.ttf', 'newsreader-bold': 'Newsreader_700Bold.ttf',
}
export const FUENTES_DISPONIBLES = Object.keys(ARCHIVOS) as FuenteId[]
/** Ruta del archivo TTF de una tipografía (para incrustarla en PDF). */
export const rutaFuente = (id: FuenteId) => path.join(process.cwd(), 'src', 'lib', 'vectorial', 'fuentes', ARCHIVOS[id])

const cache = new Map<FuenteId, opentype.Font>()
export function fuente(id: FuenteId): opentype.Font {
  let f = cache.get(id)
  if (!f) {
    const buf = fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'vectorial', 'fuentes', ARCHIVOS[id]))
    f = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer)
    cache.set(id, f)
  }
  return f
}

/** Serializa el trazado. `toPathData` de opentype.js genera «NaN» con ciertos decimales y la línea se corta: se hace a mano. */
const num = (v: number) => String(Math.round(v * 10) / 10)
function aD(path: opentype.Path): string {
  return path.commands.map((c) => {
    if (c.type === 'M' || c.type === 'L') return `${c.type}${num(c.x)} ${num(c.y)}`
    if (c.type === 'Q') return `Q${num(c.x1)} ${num(c.y1)} ${num(c.x)} ${num(c.y)}`
    if (c.type === 'C') return `C${num(c.x1)} ${num(c.y1)} ${num(c.x2)} ${num(c.y2)} ${num(c.x)} ${num(c.y)}`
    return 'Z'
  }).join('')
}

/** Composición letra por letra (avance + kerning). No usa el maquetador de opentype.js, que no soporta las ligaduras de Inter. */
function componerLinea(id: FuenteId, texto: string, x: number, y: number, tam: number, dibujar: boolean) {
  const f = fuente(id), esc = tam / f.unitsPerEm
  let cx = x, prev: opentype.Glyph | null = null
  const d: string[] = []
  for (const ch of Array.from(texto)) {
    const g = f.charToGlyph(ch)
    if (prev) { try { const k = f.getKerningValue(prev, g) * esc; if (Math.abs(k) <= tam * 0.1) cx += k /* un ajuste mayor al 10 % del cuerpo es un error de la tabla de la tipografía */ } catch { /* sin kerning */ } }
    if (dibujar && ch !== ' ') d.push(aD(g.getPath(cx, y, tam)))
    cx += (g.advanceWidth || 0) * esc
    prev = g
  }
  return { w: cx - x, d: d.join('') }
}
export const ancho = (texto: string, id: FuenteId, tam: number) => componerLinea(id, texto, 0, 0, tam, false).w

export interface BloqueTexto {
  x: number; y: number; ancho: number; texto: string; fuente: FuenteId; tam: number; color: string
  alinea?: 'izq' | 'centro' | 'der'; interlineado?: number; maxLineas?: number; opacidad?: number
}
export interface TextoDibujado { svg: string; alto: number; lineas: number; tam: number }

/** Parte el texto en líneas que caben en `anchoMax`. Una palabra más larga que la línea se deja sola (no se corta). */
export function partir(texto: string, id: FuenteId, tam: number, anchoMax: number): string[] {
  const palabras = texto.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  const lineas: string[] = []
  let actual = ''
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p
    if (!actual || ancho(prueba, id, tam) <= anchoMax) actual = prueba
    else { lineas.push(actual); actual = p }
  }
  if (actual) lineas.push(actual)
  return lineas
}

/** Dibuja un bloque de texto. Si no cabe en `maxLineas`, achica la letra (hasta 55 %) en vez de cortar palabras. */
export function bloque(b: BloqueTexto): TextoDibujado {
  const f = fuente(b.fuente)
  const inter = b.interlineado ?? 1.12
  const max = b.maxLineas ?? 99
  let tam = b.tam
  let lineas = partir(b.texto, b.fuente, tam, b.ancho)
  while ((lineas.length > max || lineas.some((l) => ancho(l, b.fuente, tam) > b.ancho * 1.001)) && tam > b.tam * 0.55) {
    tam = Math.round(tam * 0.94 * 10) / 10
    lineas = partir(b.texto, b.fuente, tam, b.ancho)
  }
  const asc = (f.ascender / f.unitsPerEm) * tam
  const paso = tam * inter
  const partes = lineas.map((l, i) => {
    const w = ancho(l, b.fuente, tam)
    const x = b.alinea === 'centro' ? b.x + (b.ancho - w) / 2 : b.alinea === 'der' ? b.x + b.ancho - w : b.x
    const d = componerLinea(b.fuente, l, x, b.y + asc + i * paso, tam, true).d
    return `<path d="${d}" fill="${b.color}"${b.opacidad != null ? ` fill-opacity="${b.opacidad}"` : ''}/>`
  })
  return { svg: partes.join(''), alto: Math.max(0, (lineas.length - 1) * paso + tam * 1.0), lineas: lineas.length, tam }
}

/** Una sola línea (sin partir), alineada; devuelve también su ancho. */
export function linea(texto: string, id: FuenteId, tam: number, x: number, y: number, color: string, alinea: 'izq' | 'centro' | 'der' = 'izq', cajaAncho = 0) {
  const f = fuente(id)
  const w = ancho(texto, id, tam)
  const xx = alinea === 'centro' ? x + (cajaAncho - w) / 2 : alinea === 'der' ? x + cajaAncho - w : x
  const asc = (f.ascender / f.unitsPerEm) * tam
  return { svg: `<path d="${componerLinea(id, texto, xx, y + asc, tam, true).d}" fill="${color}"/>`, ancho: w, alto: tam }
}
