// Tipografías de las landings de Academy. Anton (Kraft y Alta conversión) y Caveat (notas a mano) se precargan;
// las de cada estilo (Lujo, Corporativo, Aurora, Vibrante, Sereno, Tecnológico, Kraft) no se precargan: el navegador solo baja la que usa la página.
import { Anton, Bricolage_Grotesque, Caveat, Cormorant_Garamond, Courier_Prime, Fraunces, IBM_Plex_Sans, JetBrains_Mono, Space_Grotesk } from 'next/font/google'

const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat', display: 'swap' })
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-cormorant', display: 'swap', preload: false })
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex', display: 'swap', preload: false })
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk', display: 'swap', preload: false })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap', preload: false })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-tec', display: 'swap', preload: false })
const maquina = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-maquina', display: 'swap', preload: false })
const fraunces = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-fraunces', display: 'swap', preload: false })

export default function LayoutAcademyPublico({ children }: { children: React.ReactNode }) {
  return <div className={[anton, caveat, cormorant, plex, grotesk, bricolage, fraunces, mono, maquina].map((f) => f.variable).join(' ')}>{children}</div>
}
