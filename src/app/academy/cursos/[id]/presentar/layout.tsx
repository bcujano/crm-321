// Tipografía de títulos del modo presentación (la misma de las landings en estilo Kraft).
import { Anton } from 'next/font/google'

const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap' })

export default function LayoutPresentar({ children }: { children: React.ReactNode }) {
  return <div className={anton.variable}>{children}</div>
}
