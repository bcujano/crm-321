// LANDING PÚBLICA DEL SISTEMA (donde empieza la venta). Recorrido por scroll con demostraciones del sistema en movimiento (datos de ejemplo rotulados).
// El contenido y los precios viven en components/sistema; los planes salen en vivo de Dirección → Planes.
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { mercadoDe } from '@/lib/suscripciones/mercado'
import { leerVitrina } from '@/lib/suscripciones/vitrina-servidor'
import LandingSistema from '@/components/sistema/LandingSistema'

// La imagen que se ve al compartir el enlace (WhatsApp, Facebook, anuncios): una pieza comercial con la captura del sistema funcionando (public/sistema/og-sistema.jpg, 1200×630).
// Meta guarda la vista previa en memoria: tras cambiarla hay que «Volver a extraer» el enlace en el Depurador de uso compartido de Meta.
const TITULO = 'Deja de hacerlo todo tú mismo: la IA lo hace por ti | aiuda. INMO'
const DESCRIPCION = 'Sistema de gestión para inmobiliarias con gerentes de IA que llevan tus leads, tu mercado, tus obras y tu marketing, y te reportan por WhatsApp. Hecho por inmobiliarios. Demo gratis, sin tarjeta.'
export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, type: 'website', locale: 'es_EC', siteName: 'aiuda. INMO', images: [{ url: '/sistema/og-sistema.jpg', width: 1200, height: 630, alt: 'aiuda. INMO: deja de hacerlo todo tú mismo, la IA lo hace por ti' }] },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESCRIPCION, images: ['/sistema/og-sistema.jpg'] },
}

export default async function SistemaPage() {
  const mercado = mercadoDe(await headers())
  return <LandingSistema mercado={mercado} precios={await leerVitrina(mercado)} />
}
