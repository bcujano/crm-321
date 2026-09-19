import type { Metadata } from 'next'
import { Inter, Newsreader } from 'next/font/google'
import './globals.css'
import { AppShell } from '@/components/AppShell'

// Texto: Inter (la que el CRM ya declaraba). Títulos: Newsreader, serif editorial para los encabezados.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const newsreader = Newsreader({ subsets: ['latin'], variable: '--font-newsreader', display: 'swap', weight: ['400', '500', '600'] })

export const metadata: Metadata = {
  title: 'CRM 321 Soluciones Inmobiliarias',
  description: 'Sistema de gestión comercial',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="min-h-screen">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
