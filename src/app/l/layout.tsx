// Tipografías de las landings de 321. Inter y Newsreader vienen del layout raíz; Anton (diseño «Alta conversión») se declara aquí.
import { Anton } from 'next/font/google'

const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap', preload: false })

export default function LayoutLandings321({ children }: { children: React.ReactNode }) {
  return <div className={anton.variable}>{children}</div>
}
