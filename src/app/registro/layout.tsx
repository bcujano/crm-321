import type { Metadata } from 'next'
import PixelInmo from '@/components/sistema/PixelInmo'

export const metadata: Metadata = {
  title: 'Crea tu cuenta en aiuda. INMO',
  openGraph: { title: 'Crea tu cuenta en aiuda. INMO', description: 'Deja de hacerlo todo tú mismo: la IA lo hace por ti. Desde $19,90 al mes.', type: 'website', images: [{ url: '/sistema/og-sistema.jpg', width: 1200, height: 630, alt: 'aiuda. INMO: deja de hacerlo todo tú mismo, la IA lo hace por ti' }] },
  twitter: { card: 'summary_large_image', images: ['/sistema/og-sistema.jpg'] },
}

// Medición de la publicidad de aiuda. INMO (Pixel de Meta y origen de cada visita). El Pixel lo decide Byron: INMO_PIXEL_ID o, si falta, el de AiUDA.
export default function LayoutRegistro({ children }: { children: React.ReactNode }) {
  return (<>{children}<PixelInmo pixelId={process.env.INMO_PIXEL_ID || process.env.ACADEMY_PIXEL_ID || null} vista="Registro aiuda INMO" /></>)
}
