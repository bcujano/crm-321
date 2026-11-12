'use client'

// «Lo que recibes con 321» en /cargotectura: la lista única de bonos (lib/bonos-cargotectura.ts) por etapa del camino, con el miedo
// que quita cada uno y lo que vale en el catálogo. La capa permanente llega del servidor; la de promoción sale de la oferta vigente y se
// apaga sola con ella (useOferta). Aquí no hay ningún texto ni precio de bono escrito: todo viene de la base.
import { useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { useOferta } from '@/components/proyectos/BlackFriday'
import { listaBonos, porEtapa, valorBono, type BonoListo } from '@/lib/bonos-cargotectura'
import { marcaOferta, ultimoDia, type OfertaPublica } from '@/lib/oferta-reserva'

const CARBON = '#23212c', PAPEL = '#fdf8ec', NEGRO = '#0b0a0f', CALENDULA = '#fcbd1c', LATON = '#c9a35a', PINO = '#006434'
const serif = { fontFamily: 'var(--font-newsreader), Georgia, serif', fontWeight: 300 }

function Tarjeta({ b }: { b: BonoListo }) {
  const promo = b.capa === 'promocion'
  return (
    <li className="flex flex-col rounded-[18px] p-5" style={promo ? { background: NEGRO, color: PAPEL } : { background: '#fff', color: CARBON, boxShadow: '0 1px 0 rgba(35,33,44,.06)' }}>
      {promo && b.promo && (
        <span className="mb-3 w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ background: CALENDULA, color: NEGRO }}>
          {marcaOferta(b.promo)}{b.termina ? ` · hasta el ${ultimoDia(b.termina)}` : ''}
        </span>
      )}
      {b.miedo && <p className="text-[17px] italic leading-snug" style={{ ...serif, color: promo ? '#e6cf9c' : PINO }}>«{b.miedo}»</p>}
      <p className="mt-2 text-[16px] font-medium leading-snug">{b.texto}{b.condicion && <span className="font-normal opacity-60"> · {b.condicion}</span>}{b.ayuda && <> <Ayuda termino={b.ayuda} /></>}</p>
      {b.detalle && <p className="mt-1.5 text-[14px] leading-relaxed opacity-75">{b.detalle}</p>}
      {b.puntos && b.puntos.length > 0 && (
        <details className="mt-2 text-[14px]">
          <summary className="flex cursor-pointer list-none items-center gap-1 font-medium underline underline-offset-4">Ver la lista <ChevronDown size={15} /></summary>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 leading-relaxed opacity-85">{b.puntos.map((x) => <li key={x}>{x}</li>)}</ol>
        </details>
      )}
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <span className="text-[13px] font-medium" style={{ color: promo ? CALENDULA : CARBON }}>
          {b.precio ? <>Vale {b.precio}</> : valorBono(b)}
        </span>
        {b.enlace && <a href={b.enlace} className="inline-flex shrink-0 items-center gap-1 text-[13px] underline underline-offset-4">Verlo <ArrowRight size={13} /></a>}
      </div>
    </li>
  )
}

export default function BonosCargotectura({ permanentes, oferta: inicial }: { permanentes: Parameters<typeof listaBonos>[0]; oferta: OfertaPublica | null }) {
  const { oferta } = useOferta(inicial)
  // En el celular cada etapa va plegada (Byron: secciones largas «aburren y generan abandono»); en la PC, todas abiertas.
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({})
  const etapas = porEtapa(listaBonos(permanentes, oferta))
  if (!etapas.length) return null
  return (
    <section id="bonos" className="px-4 sm:px-8 pt-28 sm:pt-36 scroll-mt-6">
      <div className="mx-auto max-w-[1400px]">
        <p className="flex items-center gap-2 text-[13px] font-normal uppercase tracking-[0.08em]" style={{ color: LATON }}>Lo que recibes con 321 <Ayuda termino="bonos_321" /></p>
        <h2 className="mt-3 max-w-[900px] text-[38px] sm:text-[56px] leading-[1] tracking-[-0.02em]" style={serif}>Cada paso, con algo que te quita una duda.</h2>
        <div className="mt-12 grid gap-10 lg:grid-cols-4 lg:gap-5">
          {etapas.map((e, i) => (
            <div key={e.id}>
              <button type="button" onClick={() => setAbiertas((a) => ({ ...a, [e.id]: !a[e.id] }))} aria-expanded={!!abiertas[e.id]}
                className="flex w-full items-baseline gap-3 border-t pt-4 text-left lg:pointer-events-none" style={{ borderColor: 'rgba(35,33,44,.18)' }}>
                <span className="text-[13px] tabular-nums opacity-50">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex-1">
                  <span className="block text-[24px] leading-none" style={serif}>{e.titulo}</span>
                  <span className="mt-1 block text-[13px] opacity-60">{e.nota} · {e.bonos.length} {e.bonos.length === 1 ? 'cosa' : 'cosas'}</span>
                </span>
                <ChevronDown size={22} className={`shrink-0 self-center transition-transform lg:hidden ${abiertas[e.id] ? 'rotate-180' : ''}`} style={{ color: LATON }} />
              </button>
              <ul className={`mt-5 gap-3 ${abiertas[e.id] ? 'grid' : 'hidden lg:grid'}`}>{e.bonos.map((b) => <Tarjeta key={b.id} b={b} />)}</ul>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[13px] opacity-60">Los valores son los de la lista vigente de 321.</p>
      </div>
    </section>
  )
}
