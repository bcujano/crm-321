// Tipografía de títulos del modo presentación (la misma de las landings en estilo Kraft).
import { anton } from '@/fuentes'

export default function LayoutPresentar({ children }: { children: React.ReactNode }) {
  return <div className={anton.variable}>{children}</div>
}
