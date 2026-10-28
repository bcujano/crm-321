// Tipografías de la página personal. Inter viene del layout raíz. Ninguna se precarga: cada tema baja solo las que usa.
// Tema «Del lote al sistema»: Anton (titulares condensados), Instrument Serif (cursiva editorial), Caveat Brush (palabras a mano), JetBrains Mono (rótulos).
import { anton, mano, monoCine as mono, montserrat, serifCine as serif } from '@/fuentes'

export default function LayoutPagina({ children }: { children: React.ReactNode }) {
  return <div className={[anton, serif, mano, mono, montserrat].map((f) => f.variable).join(' ')}>{children}</div>
}
