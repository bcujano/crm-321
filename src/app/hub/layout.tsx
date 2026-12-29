// Tipografías de la portada del dominio (mismas de la página personal: Anton, serif cursiva, mono).
import { anton, monoCine as mono, serifCine as serif } from '@/fuentes'

export default function LayoutHub({ children }: { children: React.ReactNode }) {
  return <div className={[anton, serif, mono].map((f) => f.variable).join(' ')}>{children}</div>
}
