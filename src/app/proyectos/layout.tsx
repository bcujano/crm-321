import type { Metadata } from 'next'
import { EMPRESA } from '@/lib/empresa'

export const metadata: Metadata = {
  title: `Proyectos · ${EMPRESA.nombre}`,
  description: `Cabañas, glampings, casas y locales en contenedor construidos por ${EMPRESA.nombre}. Cotiza el tuyo por WhatsApp.`,
}

export default function LayoutProyectos({ children }: { children: React.ReactNode }) {
  return children
}
