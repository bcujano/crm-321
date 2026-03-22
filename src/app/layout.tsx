import type { Metadata } from 'next'
import './globals.css'
import { Sidebar } from '@/components/Sidebar'

export const metadata: Metadata = {
  title: 'CRM 321 Soluciones Inmobiliarias',
  description: 'Sistema de gestión comercial',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <Sidebar />
        <main className="pt-14 px-4 pb-4 lg:pt-6 lg:px-6 lg:pb-6 lg:ml-64">{children}</main>
      </body>
    </html>
  )
}
