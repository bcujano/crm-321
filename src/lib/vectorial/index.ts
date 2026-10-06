// Generador de piezas vectoriales: pedido → SVG (texto en trazados, imágenes incrustadas) → PNG de Meta.
import { Resvg } from '@resvg/resvg-js'
import { cargarImagen } from './imagen'
import { DIBUJAR } from './plantillas'
import { contraste, luz } from './color'
import { ESTILOS, lookDeMarca } from './estilos'
import { FORMATOS, PLANTILLAS, type PedidoVectorial } from './tipos'

export * from './tipos'
export { ESTILOS } from './estilos'
export { contraste }

const HEX = /^#[0-9a-f]{6}$/i

export function validar(p: PedidoVectorial) {
  if (!PLANTILLAS[p.plantilla]) throw new Error('Plantilla desconocida')
  if (!FORMATOS[p.formato]) throw new Error('Formato desconocido')
  for (const c of ['fondo', 'texto', 'acento'] as const) if (!HEX.test(p.marca?.[c] || '')) throw new Error(`El color «${c}» debe ser #rrggbb`)
  if (!p.datos?.titular?.trim() && p.plantilla !== 'cifra') throw new Error('Falta el titular')
}

export interface Resultado { svg: string; w: number; h: number; avisos: string[] }

export async function componer(p: PedidoVectorial): Promise<Resultado> {
  validar(p)
  const f = FORMATOS[p.formato]
  const look = p.estilo && ESTILOS[p.estilo] ? { ...ESTILOS[p.estilo] } : lookDeMarca(p.marca)
  if (p.estilo && p.acento_marca && /^#[0-9a-f]{6}$/i.test(p.marca.acento)) look.acento = p.marca.acento
  // El logo se elige según el fondo: claro sobre fondos oscuros y oscuro sobre fondos claros.
  const claro = luz(look.fondo) > 0.5
  const urlLogo = claro ? p.marca.logo_oscuro_url : p.marca.logo_url
  const [logo, foto] = await Promise.all([cargarImagen(urlLogo), PLANTILLAS[p.plantilla].usaFoto ? cargarImagen(p.datos.foto_url, { foto: true }) : Promise.resolve(null)])
  const avisos: string[] = []
  if (p.datos.foto_url && PLANTILLAS[p.plantilla].usaFoto && !foto) avisos.push('No se pudo cargar la foto (debe ser https público y pesar menos de 12 MB); se usó un fondo de color.')
  if (urlLogo && !logo) avisos.push('No se pudo cargar el logo; se usó el nombre de la marca.')
  if (contraste(look.texto, look.fondo) < 4.5) avisos.push('El texto casi no se distingue del fondo (contraste bajo): cambia el color del texto o del fondo.')
  const cuerpo = DIBUJAR[p.plantilla]({ f, look, marca: p.marca.nombre || 'Marca', d: p.datos, logo, foto })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}">${cuerpo}</svg>`
  return { svg, w: f.w, h: f.h, avisos }
}

export function aPng(svg: string): Buffer {
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'original' }, font: { loadSystemFonts: false } }).render().asPng())
}
