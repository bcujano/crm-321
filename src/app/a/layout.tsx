// Tipografías de las landings de Academy: Anton (titulares gruesos del estilo Kraft y Alta conversión) y Caveat (notas a mano).
import { Anton, Caveat } from 'next/font/google'

const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat', display: 'swap' })

export default function LayoutAcademyPublico({ children }: { children: React.ReactNode }) {
  return <div className={`${anton.variable} ${caveat.variable}`}>{children}</div>
}
