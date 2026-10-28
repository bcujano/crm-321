// Tipografías de las landings. Inter y Newsreader vienen del layout raíz. Anton se precarga; las de cada diseño no (el navegador solo baja la que usa la página).
import { anton, bricolage, caveat, cormorant, fraunces, grotesk, maquina, monoTec as mono, plex } from '@/fuentes'

export default function LayoutLandings({ children }: { children: React.ReactNode }) {
  return <div className={[anton, caveat, cormorant, plex, grotesk, bricolage, fraunces, mono, maquina].map((f) => f.variable).join(' ')}>{children}</div>
}
