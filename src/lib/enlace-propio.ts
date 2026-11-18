// Enlaces propios para regalos y descargas (Byron, 2026-11-11: «no quiero que se entregue url de supabase en los regalos ni para descargar
// regalos»). Un archivo público de nuestro almacenamiento se entrega desde nuestro dominio (/descarga/…), nunca con la dirección del proveedor.
// Un solo lugar: lo usan los entregables, los regalos de AiUDA y, como último candado, cada función que manda un mensaje.
import { academyUrl, appUrl } from '@/lib/empresa'

/** Carpetas públicas que se pueden servir desde /descarga (lo demás no sale por ahí). */
export const DESCARGAS_PERMITIDAS: { bucket: string; prefijos: string[] }[] = [
  { bucket: 'academy-medios', prefijos: ['regalos/', 'ebooks/'] },
]

const RE_PUBLICO = /https?:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/([^/\s?#]+)\/([^\s?#)"'<>\]]+)/gi

const permitido = (bucket: string, ruta: string) => DESCARGAS_PERMITIDAS.some((d) => d.bucket === bucket && d.prefijos.some((p) => ruta.startsWith(p)))

/** Un enlace de descarga en nuestro dominio. `base`: el de la marca (AiUDA usa el de Academy). Si no es un archivo permitido, queda igual. */
export function enlacePropio(url: string, base?: 'academy' | 'app'): string {
  RE_PUBLICO.lastIndex = 0
  const m = RE_PUBLICO.exec(url)
  if (!m || !permitido(m[1], decodeURIComponent(m[2]))) return url
  const dominio = base === 'academy' ? academyUrl() : appUrl()
  return `${dominio}/descarga/${m[1]}/${m[2]}`
}

/** Cambia todo enlace público de nuestro almacenamiento dentro de un texto por su enlace propio (último candado antes de enviar). */
export function sinEnlacesDelProveedor(texto: string, base?: 'academy' | 'app'): string {
  if (!texto || !/supabase\.co\/storage/i.test(texto)) return texto
  return texto.replace(RE_PUBLICO, (u) => enlacePropio(u, base))
}
