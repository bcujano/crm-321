import type { Metadata } from 'next'
import { EMPRESA, appUrl } from '@/lib/empresa'
import { bricolage } from '@/fuentes'

const titulo = `Cargotectura de lujo en Ecuador · ${EMPRESA.nombre}`
const descripcion = `Suites, glampings, hoteles y casas de lujo en contenedor, al menos 25 % más baratos que la construcción tradicional y listos en semanas. Arma tu proyecto y mira cuánto te deja.`

// Vista previa al compartir el enlace (WhatsApp, Facebook): imagen en JPG porque WhatsApp no muestra WebP.
export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  openGraph: {
    title: titulo,
    description: descripcion,
    url: `${appUrl()}/cargotectura`,
    type: 'website',
    locale: 'es_EC',
    images: [{ url: `${appUrl()}/proyectos/compartir.jpg`, width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', title: titulo, description: descripcion, images: [`${appUrl()}/proyectos/compartir.jpg`] },
}

export default function LayoutProyectos({ children }: { children: React.ReactNode }) {
  return <div className={bricolage.variable}>{children}</div>
}
