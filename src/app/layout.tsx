import type { Metadata } from 'next'
import { Inter, Newsreader } from 'next/font/google'
import './globals.css'
import { headers } from 'next/headers'
import { AppShell } from '@/components/AppShell'

// Texto: Inter (la que el CRM ya declaraba). Títulos: Newsreader, serif editorial para los encabezados.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const newsreader = Newsreader({ subsets: ['latin'], variable: '--font-newsreader', display: 'swap', weight: ['400', '500', '600'] })

// Marca de 321 (public/brand/LEEME.txt). Academy tiene su propia identidad: su dominio no se toca.
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get('host') || ''
  if (host.startsWith('academy.')) return { title: 'AiUDA Academy' }
  return {
    metadataBase: new URL('https://crm.321archlab.com'),
    title: 'CRM 321 Soluciones Inmobiliarias',
    description: 'Sistema de gestión comercial',
    icons: { icon: [{ url: '/brand/icono-321.png', type: 'image/png' }], apple: '/brand/icono-321.png', shortcut: '/brand/icono-321.png' },
    openGraph: { title: 'CRM 321 Soluciones Inmobiliarias', siteName: '321 Soluciones Inmobiliarias', images: [{ url: '/brand/og-321.jpg', width: 1200, height: 630 }] },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // El dominio de Academy es público: sin sesión, sin barra lateral. Lo decide el servidor por el dominio para que
  // la landing llegue ya armada (rápida para la pauta) y no pase por la comprobación de sesión del CRM.
  const host = (await headers()).get('host') || ''
  const esAcademy = host.startsWith('academy.')
  return (
    <html lang="es" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="min-h-screen">
        {esAcademy ? children : <AppShell>{children}</AppShell>}
      </body>
    </html>
  )
}
