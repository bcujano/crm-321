// Generador de piezas vectoriales: pedido → SVG (texto en trazados, imágenes incrustadas) → PNG de Meta.
import { Resvg } from '@resvg/resvg-js'
import { cargarImagen } from './imagen'
import { DIBUJAR } from './plantillas'
import { contraste } from './color'
import { FORMATOS, PLANTILLAS, type PedidoVectorial } from './tipos'

export * from './tipos'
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
  const [logo, foto] = await Promise.all([cargarImagen(p.marca.logo_url), PLANTILLAS[p.plantilla].usaFoto ? cargarImagen(p.datos.foto_url, { foto: true }) : Promise.resolve(null)])
  const avisos: string[] = []
  if (p.datos.foto_url && PLANTILLAS[p.plantilla].usaFoto && !foto) avisos.push('No se pudo cargar la foto (debe ser https público y pesar menos de 12 MB); se usó un fondo de color.')
  if (p.marca.logo_url && !logo) avisos.push('No se pudo cargar el logo; se usó el nombre de la marca.')
  if (contraste(p.marca.texto, p.marca.fondo) < 4.5) avisos.push('El texto casi no se distingue del fondo (contraste bajo): cambia el color del texto o del fondo.')
  const cuerpo = DIBUJAR[p.plantilla]({ f, m: p.marca, d: p.datos, logo, foto })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}">${cuerpo}</svg>`
  return { svg, w: f.w, h: f.h, avisos }
}

export function aPng(svg: string): Buffer {
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'original' }, font: { loadSystemFonts: false } }).render().asPng())
}
