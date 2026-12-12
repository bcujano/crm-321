// Banner que se desplaza solo con las empresas que ya contrataron el sistema. SOLO entran las autorizadas por escrito (src/data/prueba-social.json → «clientes»):
// nunca se inventan nombres ni logos. Con menos de 3 no se muestra (una cinta con un nombre repetido sería engañosa).
import datos from '@/data/prueba-social.json'

type Cliente = { nombre: string; logo?: string; autorizado?: boolean }
const CLIENTES = ((datos as { clientes?: Cliente[] }).clientes || []).filter((c) => c.autorizado === true && c.nombre)

export default function ClientesBanner() {
  if (CLIENTES.length < 3) return null
  const base = [...CLIENTES]
  while (base.length < 8) base.push(...CLIENTES)
  const fila = [...base, ...base]
  return (
    <div className="border-y border-border bg-surface py-6" aria-label="Empresas que ya usan el sistema">
      <p className="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-text-muted">Empresas que ya usan el sistema</p>
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="cinta-anim flex w-max items-center gap-12 [animation:cinta_32s_linear_infinite]">
          {fila.map((c, i) => (
            <span key={i} className="flex shrink-0 items-center gap-3 text-text-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.logo ? <img src={c.logo} alt={c.nombre} className="h-9 w-auto max-w-[140px] object-contain opacity-80" /> : <b className="font-display text-xl text-text">{c.nombre}</b>}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
