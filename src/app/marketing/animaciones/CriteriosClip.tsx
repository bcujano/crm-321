'use client'

// Por qué se eligió un clip (docs/50-clipping-y-yapping.md §5.2). Cada criterio con lo que dijo el video (la cita) y de dónde sale.
// El puntaje no lo pone un modelo: es la cuenta de criterios cumplidos sobre los que se pudieron evaluar (lib/marketing/clipping.ts).
import Ayuda from '@/components/Ayuda'
import { CRITERIOS_CLIP, puntajeClip, type DatosClip } from '@/lib/marketing/clipping'

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const COMO = { modelo: 'lo lee la IA en lo que se dice', cuenta: 'lo mide el sistema', dato: 'dato de YouTube' } as const

/** «7 de 9 criterios»: lo que se muestra en la lista y en la ficha. */
export function textoPuntaje(clip: Pick<DatosClip, 'criterios'> | null | undefined) {
  const p = puntajeClip(clip?.criterios)
  return p.evaluables ? `${p.cumplidos} de ${p.evaluables} criterios` : 'Sin criterios evaluados'
}

export function CriteriosClip({ clip, enlaceFuente }: { clip: DatosClip; enlaceFuente?: string }) {
  const porId = new Map((clip.criterios || []).map((r) => [r.id, r]))
  const p = puntajeClip(clip.criterios)
  return (
    <section className="rounded-xl border border-border bg-white p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">Por qué se eligió este clip <Ayuda termino="criterios_clip" /></h3>
      <p className="mb-3 text-xs text-text-muted">
        Clip {clip.numero} de {clip.total} · del minuto {mmss(clip.inicio)} al {mmss(clip.fin)} del video
        {enlaceFuente && <> (<a href={enlaceFuente} target="_blank" rel="noreferrer" className="text-accent underline">ver ese tramo</a>)</>}
        {' · '}<b>{p.evaluables ? `cumple ${p.cumplidos} de ${p.evaluables}` : 'sin criterios evaluados'}</b>
        {p.evaluables < p.total && ` (${p.total - p.evaluables} no se pudieron evaluar)`}
      </p>
      <ul className="grid gap-2">
        {CRITERIOS_CLIP.map((c) => {
          const r = porId.get(c.id)
          const marca = r?.cumple === true ? '✓' : r?.cumple === false ? '✗' : '—'
          const color = r?.cumple === true ? 'text-emerald-700' : r?.cumple === false ? 'text-red-700' : 'text-text-muted'
          return (
            <li key={c.id} className="grid grid-cols-[1.25rem_1fr] gap-1 text-xs">
              <span className={`font-semibold ${color}`}>{marca}</span>
              <div className="min-w-0">
                <p>{c.texto}</p>
                {r?.cita && <p className="mt-0.5 rounded bg-surface px-1.5 py-1 italic">«{r.cita}»</p>}
                {r?.valor && <p className="mt-0.5 text-text-muted">{r.valor}</p>}
                {!r || r.cumple == null ? <p className="text-[11px] text-text-muted">No se pudo evaluar{c.como === 'dato' ? ': el video no tiene datos de retención en YouTube' : ''}.</p> : null}
                <p className="text-[10px] text-text-muted">Cómo: {COMO[c.como]} · Fuente: {/^https?:/.test(c.fuente.url) ? <a href={c.fuente.url} target="_blank" rel="noreferrer" className="underline">{c.fuente.nombre}</a> : c.fuente.nombre}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-[11px] text-text-muted">Todos los criterios valen lo mismo: ninguna fuente dice que uno pese más. Cuando haya clips publicados, el semáforo de cada uno dirá cuáles acompañan a los que rinden.</p>
    </section>
  )
}
