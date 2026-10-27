// Tipografías de la página personal. Inter viene del layout raíz. Ninguna se precarga: cada tema baja solo las que usa.
// Tema «Del lote al sistema»: Anton (titulares condensados), Instrument Serif (cursiva editorial), Caveat Brush (palabras a mano), JetBrains Mono (rótulos).
import { Anton, Caveat_Brush, Instrument_Serif, JetBrains_Mono, Montserrat } from 'next/font/google'

const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap', preload: false })
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif-cine', display: 'swap', preload: false })
const mano = Caveat_Brush({ subsets: ['latin'], weight: '400', variable: '--font-mano', display: 'swap', preload: false })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-cine', display: 'swap', preload: false })
// Link tree (estilo póster tipográfico en blanco y negro): Anton + Montserrat + mono.
const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-montserrat', display: 'swap', preload: false })

export default function LayoutPagina({ children }: { children: React.ReactNode }) {
  return <div className={[anton, serif, mano, mono, montserrat].map((f) => f.variable).join(' ')}>{children}</div>
}
