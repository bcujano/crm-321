// Tipografías de las landings de Academy. Anton (Kraft y Alta conversión) y Caveat (notas a mano) se precargan;
// las de cada estilo (Lujo, Corporativo, Aurora, Vibrante, Sereno, Tecnológico, Kraft) no se precargan: el navegador solo baja la que usa la página.
import { anton, bricolage, caveat, cormorant, fraunces, grotesk, maquina, monoTec as mono, plex } from '@/fuentes'

export default function LayoutAcademyPublico({ children }: { children: React.ReactNode }) {
  return <div className={[anton, caveat, cormorant, plex, grotesk, bricolage, fraunces, mono, maquina].map((f) => f.variable).join(' ')}>{children}</div>
}
