import type { Metadata } from 'next'
import { EMPRESA, appUrl, proyectosUrl } from '@/lib/empresa'

const titulo = `Cuánto cuesta construir con contenedores en Ecuador · ${EMPRESA.nombre}`
const descripcion = 'Informe abierto: precio por metro cuadrado de una casa o cabaña en contenedor según el tamaño, el acabado y la región, comparado con la obra tradicional. Con fuentes oficiales.'

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  openGraph: { title: titulo, description: descripcion, url: `${proyectosUrl()}/costos`, type: 'article', locale: 'es_EC',
    images: [{ url: `${appUrl()}/proyectos/compartir.jpg`, width: 1200, height: 630 }] },
}

export default function LayoutCostos({ children }: { children: React.ReactNode }) {
  return children
}
