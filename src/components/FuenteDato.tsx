// Etiqueta que acompaña a cada número: de dónde sale (321, mercado o sin dato). Regla de
// `lib/fuente-dato.ts`. Pasando el cursor se lee el detalle; si hay enlace, se abre.
import type { Fuente } from '@/lib/fuente-dato'
import Ayuda from '@/components/Ayuda'

const ESTILO: Record<Fuente['tipo'], string> = {
  '321': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  mercado: 'bg-sky-50 text-sky-800 border-sky-200',
  sin_dato: 'bg-gray-100 text-gray-600 border-gray-200',
}

export function FuenteDato({ fuente, ayuda = true }: { fuente: Fuente; ayuda?: boolean }) {
  const base = `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${ESTILO[fuente.tipo]}`
  const texto = <span title={fuente.detalle}>{fuente.etiqueta}</span>
  return (
    <span className="inline-flex items-center gap-1">
      {fuente.url
        ? <a href={fuente.url} target="_blank" rel="noopener noreferrer" className={`${base} hover:underline`}>{texto} ↗</a>
        : <span className={base}>{texto}</span>}
      {ayuda && <Ayuda termino="fuente_del_dato" />}
    </span>
  )
}
