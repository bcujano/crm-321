'use client'

// «Todo lo que incluye cada plan»: sale del catálogo de ítems (lib/suscripciones/catalogo-items.ts), la misma lista que Byron asigna en su panel.
// Cada plan muestra lo que SUMA, agrupado por área, con qué hace, para qué sirve y su valor; lo del nivel anterior queda resumido.
import { useState } from 'react'
import { Check } from 'lucide-react'
import { esSoloEcuador } from '@/lib/suscripciones/mercado'
import { AREAS, incluidoEn, ITEMS, ORDEN_NIVEL, type Nivel } from '@/lib/suscripciones/catalogo-items'

const NOMBRE: Record<string, string> = { FREE: 'Free (demo)', BASICO: 'Básico', PRO: 'Pro', LEYENDA: 'Leyenda', EMPRESAS: 'Empresas' }
const COLOR: Record<string, string> = { FREE: '#94a3b8', BASICO: '#ff8a45', PRO: '#ff6a1a', LEYENDA: '#ea580c', EMPRESAS: '#34d399' }
const Valor = ({ v }: { v: number }) => <span className="inline-flex gap-0.5" aria-label={`Valor ${v} de 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={`h-1.5 w-3 rounded-full ${n <= v ? 'bg-accent' : 'bg-border'}`} />)}</span>

export default function TodoIncluido({ usa = false }: { usa?: boolean }) {
  const visibles = (l: typeof ITEMS) => (usa ? l.filter((i) => !esSoloEcuador(i.nombre)) : l)
  const [nivel, setNivel] = useState<Nivel>('LEYENDA')
  const k = ORDEN_NIVEL.indexOf(nivel)
  const nuevos = visibles(ITEMS.filter((i) => i.rec === nivel))
  const heredados = k > 0 ? visibles(incluidoEn(ORDEN_NIVEL[k - 1])).length : 0
  const total = visibles(incluidoEn(nivel)).length
  const c = COLOR[nivel]
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Plan">
        {ORDEN_NIVEL.map((n) => <button key={n} role="tab" aria-selected={n === nivel} onClick={() => setNivel(n)} className={`rounded-full border px-5 py-2 text-sm font-semibold transition-all ${n === nivel ? 'scale-105 text-white shadow-lg' : 'border-border bg-surface text-text-muted hover:text-text'}`} style={n === nivel ? { background: COLOR[n], borderColor: COLOR[n] } : undefined}>{NOMBRE[n]}</button>)}
      </div>
      <p className="mx-auto mt-5 max-w-2xl text-center text-sm text-text-muted"><b className="font-display text-3xl text-text" style={{ color: c }}>{total}</b> herramientas y utilidades en total{heredados ? <> · <b className="text-text">{nuevos.length} nuevas</b> sobre {NOMBRE[ORDEN_NIVEL[k - 1]]}</> : null}</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {AREAS.map((a) => {
          const lista = nuevos.filter((i) => i.area === a)
          if (!lista.length) return null
          return (
            <section key={a} data-rev className="rounded-3xl border border-border bg-surface p-5">
              <h3 className="font-display text-xl text-text" style={{ color: c }}>{a}</h3>
              <ul className="mt-3 space-y-3">
                {lista.map((i) => (
                  <li key={i.id} className="flex gap-3">
                    <Check size={16} className="mt-0.5 shrink-0" style={{ color: c }} />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-text">{i.nombre}<Valor v={i.valor} />{i.pronto ? <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-medium text-amber-400">Próximamente</span> : null}{i.instalacion ? <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">Instalación única ${i.instalacion}</span> : null}</p>
                      <p className="text-xs leading-relaxed text-text-muted">{i.que}</p>
                      <p className="text-xs leading-relaxed text-text-muted/80"><b className="text-text-muted">Para qué:</b> {i.para}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
        {!nuevos.length && <p className="text-center text-sm text-text-muted lg:col-span-2">Este nivel no suma herramientas propias: es la puerta de entrada.</p>}
      </div>
      {heredados > 0 && <p className="mt-6 text-center text-sm text-text-muted">Y además <b className="text-text">todo lo de {NOMBRE[ORDEN_NIVEL[k - 1]]}</b> ({heredados} herramientas y utilidades).</p>}
    </div>
  )
}
