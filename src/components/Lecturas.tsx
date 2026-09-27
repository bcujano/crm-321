// El bloque «cómo se lee esto» que va en cada pantalla del CRM (regla R1 de Byron).
//
// Estaba escrito a mano dentro de `app/page.tsx` (Hoy). Se sacó aquí para que las demás
// pantallas usen exactamente el mismo bloque y no aparezcan siete variantes distintas.
// El texto de cabecera es parte del contrato con Byron: cada lectura es una cuenta sobre
// datos que ya están en el CRM, con su fuente y para quién sirve, y ninguna la escribe una IA.
import type { Lectura } from '@/lib/hoy-lectura'

export function Lecturas({
  items,
  titulo = 'Cómo se lee esto',
  className = 'bg-white rounded-xl border border-border p-5 mb-4',
}: {
  items: Lectura[]
  titulo?: string
  className?: string
}) {
  if (!items.length) return null
  return (
    <div className={className}>
      <p className="eyebrow mb-1">{titulo}</p>
      <p className="text-xs text-text-muted mb-3">
        Cada lectura es una cuenta sobre datos que ya están en el CRM, con su fuente y para quién
        sirve. <b className="text-text">Ninguna la escribe una IA</b>: si falta el dato, la lectura no aparece.
      </p>
      <div className="grid md:grid-cols-2 gap-3">
        {items.map((l) => (
          <div
            key={l.titulo}
            className={`rounded-lg border p-3 ${
              l.tono === 'alerta'
                ? 'border-amber-200 bg-amber-50'
                : l.tono === 'oportunidad'
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-border'
            }`}
          >
            <p className="text-sm font-medium">{l.titulo}</p>
            <p className="text-xs text-text-muted mt-1">{l.texto}</p>
            <p className="text-[11px] text-text-muted mt-2">
              {l.fuente} · <b>{l.para}</b>
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
