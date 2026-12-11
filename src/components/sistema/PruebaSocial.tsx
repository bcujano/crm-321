// Marcas y empresas + testimonios de la landing. Los datos viven en src/data/prueba-social.json y SOLO se muestra lo autorizado por escrito:
// nunca se inventan logos, nombres ni frases. Sin testimonios cargados, la sección de testimonios no aparece (no queda un hueco ni un texto falso).
import datos from '@/data/prueba-social.json'
import { Quote } from 'lucide-react'

type Marca = { nombre: string; detalle?: string }
type Testimonio = { nombre: string; cargo?: string; empresa?: string; texto: string; foto?: string; autorizado?: boolean }
const MARCAS = (datos.marcas || []) as Marca[]
const TESTIMONIOS = ((datos.testimonios || []) as Testimonio[]).filter((t) => t.autorizado === true && t.texto)

export default function PruebaSocial() {
  if (!MARCAS.length && !TESTIMONIOS.length) return null
  return (
    <div>
      {MARCAS.length > 0 && (
        <div data-rev className="text-center">
          <p className="eyebrow">Marcas y empresas detrás del sistema</p>
          <ul className="mt-6 flex flex-wrap items-stretch justify-center gap-3">
            {MARCAS.map((m) => (
              <li key={m.nombre} className="rounded-2xl border border-border bg-surface px-6 py-4 text-left">
                <b className="font-display text-xl text-text">{m.nombre}</b>
                {m.detalle && <p className="text-xs text-text-muted">{m.detalle}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {TESTIMONIOS.length > 0 && (
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {TESTIMONIOS.map((t) => (
            <figure key={t.nombre + t.texto.slice(0, 12)} data-rev className="flex flex-col rounded-3xl border border-border bg-surface p-6">
              <Quote size={22} className="text-accent" />
              <blockquote className="mt-3 flex-1 leading-relaxed text-text">«{t.texto}»</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 text-sm">
                {t.foto ? <img src={t.foto} alt={t.nombre} className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 font-bold text-accent">{t.nombre.charAt(0)}</span>}
                <span><b className="block text-text">{t.nombre}</b><span className="text-text-muted">{[t.cargo, t.empresa].filter(Boolean).join(' · ')}</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}
