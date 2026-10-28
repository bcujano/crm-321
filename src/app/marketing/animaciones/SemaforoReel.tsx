'use client'

// Semáforo de viralidad de un reel publicado (src/lib/semaforo-viral.ts): color, por qué, y cada señal contra la mediana de la cuenta.
import { useState } from 'react'
import Ayuda from '@/components/Ayuda'
import type { Semaforo } from '@/lib/semaforo-viral'

const COLOR = {
  verde: { punto: 'bg-emerald-500', texto: 'Le va mejor que a tus {de}', chip: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  amarillo: { punto: 'bg-amber-400', texto: 'Le va como a tus {de}', chip: 'border-amber-200 bg-amber-50 text-amber-800' },
  rojo: { punto: 'bg-red-500', texto: 'Le va peor que a tus {de}', chip: 'border-red-200 bg-red-50 text-red-800' },
  gris: { punto: 'bg-gray-300', texto: 'Aún sin juicio', chip: 'border-border bg-surface-alt/50 text-text-muted' },
}
const fmt = (n: number, u: string) => `${n.toLocaleString('es-EC', { maximumFractionDigits: 1 })}${u === '%' ? ' %' : u === 's' ? ' s' : ''}`

export function SemaforoReel({ s, de = 'reels' }: { s: Semaforo | { error: string } | undefined; de?: 'reels' | 'carruseles' }) {
  const [abierto, setAbierto] = useState(false)
  if (!s) return <p className="text-[11px] text-text-muted">Leyendo métricas de Instagram…</p>
  if ('error' in s) return <p className="text-[11px] text-text-muted">Semáforo: {s.error}</p>
  const c = COLOR[s.color], m = s.metricas
  return (
    <div className={`rounded-lg border px-2.5 py-2 text-[11px] ${c.chip}`}>
      <button type="button" onClick={() => setAbierto((x) => !x)} className="flex w-full items-center gap-2 text-left">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${c.punto}`} />
        <span className="font-medium">{c.texto.replace('{de}', de)}</span>
        <Ayuda termino={de === 'carruseles' ? 'semaforo_carrusel' : 'semaforo_viral'} />
        <span className="ml-auto opacity-70">{abierto ? 'ocultar' : 'ver por qué'}</span>
      </button>
      {abierto && (
        <div className="mt-1.5 grid gap-1">
          <p>{s.motivo}</p>
          {s.senales.map((x) => <p key={x.id}>{x.mejor ? '✓' : '✗'} {x.nombre}: <b>{fmt(x.valor, x.unidad)}</b> (tu mediana: {fmt(x.mediana, x.unidad)})</p>)}
          <p className="opacity-70">Alcance {m.alcance ?? '—'} · vistas {m.vistas ?? '—'} · likes {m.likes ?? '—'} · envíos {m.envios ?? '—'} · guardados {m.guardados ?? '—'} · comentarios {m.comentarios ?? '—'}{m.enlace ? <> · <a href={m.enlace} target="_blank" rel="noreferrer" className="underline">verlo en Instagram</a></> : null}</p>
        </div>
      )}
    </div>
  )
}
