// Imágenes de la portada para vender el ebook: portada 2:3 para Kindle/Amazon y mockup cuadrado para anuncios (libro sobre fondo de marca).
import { Resvg } from '@resvg/resvg-js'
import { mezclar } from '@/lib/vectorial/color'
import type { Look } from '@/lib/vectorial/estilos'

const render = (svg: string, ancho: number) => Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: ancho }, font: { loadSystemFonts: false } }).render().asPng())

/** Portada para Kindle/Amazon: 1600×2400 px (2:3). Amazon pide mínimo 1000 px de lado mayor y recomienda 2560 px. */
export const portadaKindle = (portadaSvg: string) => render(portadaSvg, 1600)

/** Mockup 1080×1080 para anuncios: el libro con lomo, cantos y sombra sobre un degradado de los colores del estilo. Sin texto: el anuncio lo pone el generador vectorial. */
export function mockupAnuncio(portadaPng: Buffer, look: Look): Buffer {
  const W = 1080, bw = 500, bh = 750, x = (W - bw) / 2 + 20, y = 150
  const img = `data:image/png;base64,${portadaPng.toString('base64')}`
  const claro = mezclar(look.fondo, '#ffffff', 0.12), oscuro = mezclar(look.fondo, '#000000', 0.35)
  const cantos = Array.from({ length: 14 }, (_, i) => `<line x1="${x + bw + 2 + i * 1.6}" y1="${y + 6 + i * 0.5}" x2="${x + bw + 2 + i * 1.6}" y2="${y + bh - 6 + i * 0.5}" stroke="#ffffff" stroke-opacity="${0.5 - i * 0.025}" stroke-width="1"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}">
<defs><linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${claro}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient>
<radialGradient id="luz" cx="0.35" cy="0.3" r="0.7"><stop offset="0" stop-color="${look.acento}" stop-opacity="0.38"/><stop offset="1" stop-color="${look.acento}" stop-opacity="0"/></radialGradient>
<linearGradient id="lomo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<filter id="sombra" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26"/></filter></defs>
<rect width="${W}" height="${W}" fill="url(#fondo)"/><rect width="${W}" height="${W}" fill="url(#luz)"/>
<ellipse cx="${x + bw / 2 + 30}" cy="${y + bh + 34}" rx="${bw * 0.6}" ry="30" fill="#000" fill-opacity="0.55" filter="url(#sombra)"/>
<polygon points="${x + bw},${y + 4} ${x + bw + 24},${y + 14} ${x + bw + 24},${y + bh + 10} ${x + bw},${y + bh}" fill="#e8e6e1"/>${cantos}
<image href="${img}" xlink:href="${img}" x="${x}" y="${y}" width="${bw}" height="${bh}" preserveAspectRatio="xMidYMid slice"/>
<rect x="${x}" y="${y}" width="46" height="${bh}" fill="url(#lomo)"/><rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="none" stroke="#000" stroke-opacity="0.25"/>
</svg>`
  return render(svg, W)
}
