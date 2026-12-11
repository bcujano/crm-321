import type { Metadata } from 'next'
import { inter, newsreader } from '@/fuentes'
import './globals.css'
import { headers } from 'next/headers'
import { AppShell } from '@/components/AppShell'
import { EMPRESA, appUrl } from '@/lib/empresa'

// Texto: Inter (la que el CRM ya declaraba). Títulos: Newsreader, serif editorial para los encabezados.

// Marca de 321 (public/brand/LEEME.txt). Academy tiene su propia identidad: su dominio no se toca.
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get('host') || ''
  if (host.startsWith('academy.')) return { title: 'iAcademy' }
  return {
    metadataBase: new URL(appUrl()),
    title: `CRM ${EMPRESA.nombre}`,
    description: 'Sistema de gestión comercial',
    icons: { icon: [{ url: '/brand/icono-321.png', type: 'image/png' }], apple: '/brand/icono-321.png', shortcut: '/brand/icono-321.png' },
    openGraph: { title: `CRM ${EMPRESA.nombre}`, siteName: EMPRESA.nombre, images: [{ url: '/brand/og-321.jpg', width: 1200, height: 630 }] },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // El dominio de Academy es público: sin sesión, sin barra lateral. Lo decide el servidor por el dominio para que
  // la landing llegue ya armada (rápida para la pauta) y no pase por la comprobación de sesión del CRM.
  const host = (await headers()).get('host') || ''
  const esAcademy = host.startsWith('academy.')
  return (
    <html lang="es" className={`${inter.variable} ${newsreader.variable}`} suppressHydrationWarning>
      <head>
        {/* Tema claro/oscuro: se decide antes de pintar (preferencia guardada; sin preferencia, oscuro en la landing y claro en el CRM) para que no parpadee. */}
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('tema');var v=/^\\/(sistema|registro)(\\/|$)/.test(location.pathname);if(t==='oscuro'||(!t&&v))document.documentElement.classList.add('oscuro')}catch(e){}" }} />
      </head>
      <body className="min-h-screen">
        {esAcademy ? children : <AppShell>{children}</AppShell>}
      </body>
    </html>
  )
}
