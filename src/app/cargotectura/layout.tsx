import type { Metadata } from 'next'
import { EMPRESA, appUrl } from '@/lib/empresa'
import { bricolage } from '@/fuentes'
import Embudo from '@/components/proyectos/Embudo'

const titulo = `Cargotectura de lujo en Ecuador · ${EMPRESA.nombre}`
const descripcion = `Suites, glampings, hoteles y casas de lujo en contenedor, al menos 25 % más baratos que la construcción tradicional y listos en semanas. Arma tu proyecto y mira cuánto te deja.`

// Vista previa al compartir el enlace (WhatsApp, Facebook): imagen en JPG porque WhatsApp no muestra WebP.
export const metadata: Metadata = {
  title: titulo,
  alternates: { canonical: `${appUrl()}/cargotectura` },
  keywords: ['cargotectura', 'casas contenedor Ecuador', 'suites en contenedor', 'glamping Ecuador', 'construcción con contenedores', 'Airbnb contenedor', 'casas modulares de lujo'],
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

// Datos estructurados para buscadores: quién es 321 y qué ofrece en cargotectura (sin cifras: las cuentas viven en la página).
const datosEstructurados = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'HomeAndConstructionBusiness', '@id': `${appUrl()}/#empresa`, name: EMPRESA.nombre, url: `${appUrl()}/cargotectura`, telephone: EMPRESA.telefonoVisible, areaServed: { '@type': 'Country', name: 'Ecuador' }, address: { '@type': 'PostalAddress', addressLocality: EMPRESA.ciudad, addressCountry: 'EC' } },
    { '@type': 'Service', name: 'Cargotectura de lujo: suites, glampings, hoteles y casas en contenedor', serviceType: 'Construcción con contenedores marítimos', provider: { '@id': `${appUrl()}/#empresa` }, areaServed: { '@type': 'Country', name: 'Ecuador' }, url: `${appUrl()}/cargotectura` },
  ],
}

export default function LayoutCargotectura({ children }: { children: React.ReactNode }) {
  return (
    <div className={bricolage.variable}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
      {children}
      <Embudo pixelId={process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID || null} />
    </div>
  )
}
