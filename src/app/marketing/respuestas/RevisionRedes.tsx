'use client'

// Marketing → Respuestas en redes → Revisión (antes: tarea programada de Claude «revision-redes»; Byron, 2026-11-19). El sistema
// califica cada respuesta del agente tres veces al día y arma el informe de la semana los lunes. Aquí no se envía ni se cambia nada.
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'
import type { Calificado, InformeSemana, Nivel } from '@/lib/revision-redes'

const NIVEL: Record<Nivel, { t: string; c: string }> = {
  error: { t: 'Error', c: 'bg-red-50 text-red-700' }, floja: { t: 'Floja', c: 'bg-amber-50 text-amber-800' }, buena: { t: 'Buena', c: 'bg-emerald-50 text-emerald-700' },
}
const hora = (f: string) => new Date(f).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function RevisionRedes() {
  const [d, setD] = useState<{ dias: { fecha: string; datos: { eventos: Calificado[] } }[]; semana: { fecha: string; datos: InformeSemana } | null; falta_sql?: boolean } | null>(null)
  const [filtro, setFiltro] = useState<'atender' | 'todo'>('atender')
  useEffect(() => { acaFetch<any>('/api/marketing/redes/revision').then(setD).catch(() => setD({ dias: [], semana: null })) }, [])
  if (!d) return <div className="flex items-center gap-2 text-sm text-text-muted p-4"><Loader2 size={14} className="animate-spin" /> Cargando la revisión…</div>

  const eventos = d.dias.flatMap((x) => x.datos.eventos || []).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const resp = eventos.filter((e) => e.evento === 'respuesta')
  const fallos = eventos.filter((e) => e.evento === 'fallo')
  const visibles = filtro === 'atender' ? [...eventos.filter((e) => e.nivel === 'error' || e.nivel === 'floja'), ...fallos] : eventos
  const n = (x: Nivel) => resp.filter((e) => e.nivel === x).length

  return (
    <section className="rounded-xl border border-border bg-white p-5">
      <h2 className="mb-1 text-base font-semibold flex items-center gap-1">Revisión de las respuestas <Ayuda termino="revision_redes" /></h2>
      <p className="text-xs text-text-muted mb-3">Últimos 7 días: {resp.length} respuestas · {n('error')} con error · {n('floja')} flojas · {n('buena')} buenas · {fallos.length} que Meta rechazó.</p>
      {d.falta_sql && <p className="text-xs text-amber-700 mb-2">Falta pegar la migración 111 en Supabase para que se guarde la revisión.</p>}

      <div className="flex gap-2 mb-3">
        {(['atender', 'todo'] as const).map((f) => (
          <button key={f} onClick={() => setFiltro(f)} className={`rounded-lg border px-3 py-1 text-xs ${filtro === f ? 'border-accent text-accent' : 'border-border text-text-muted'}`}>
            {f === 'atender' ? 'Lo que hay que mirar' : 'Todo'}
          </button>
        ))}
      </div>
      {visibles.length === 0 && <p className="text-sm text-text-muted">{filtro === 'atender' ? 'Nada con error ni flojo en 7 días.' : 'Sin actividad en 7 días.'}</p>}
      <ul className="space-y-3">
        {visibles.slice(0, 60).map((e) => (
          <li key={e.id} className="border-b border-border pb-3 last:border-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
              {e.evento === 'fallo' ? <span className="rounded px-1.5 py-0.5 font-semibold bg-red-50 text-red-700">Meta lo rechazó</span>
                : e.evento === 'ignorado' ? <span className="rounded px-1.5 py-0.5 bg-surface-alt">No respondió</span>
                : e.nivel ? <span className={`rounded px-1.5 py-0.5 font-semibold ${NIVEL[e.nivel].c}`}>{NIVEL[e.nivel].t}</span>
                : <span className="rounded px-1.5 py-0.5 bg-surface-alt">Sin calificar</span>}
              <span>{e.marca}</span><span>·</span><span>{hora(e.created_at)}</span>
            </div>
            <p className="text-sm mt-1"><span className="text-text-muted">Llegó:</span> «{e.texto}»</p>
            {e.respuesta && <p className="text-sm"><span className="text-text-muted">Salió:</span> «{e.respuesta}»</p>}
            {e.motivos.length > 0 && <p className="text-xs text-text-muted mt-1">{e.motivos.join(' · ')}</p>}
            {e.error && <p className="text-xs text-red-600 mt-1">{e.error}</p>}
          </li>
        ))}
      </ul>

      {d.semana && (
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-sm font-semibold mb-2">Informe de la semana ({d.semana.datos.desde} al {d.semana.datos.hasta})</h3>
          {d.semana.datos.marcas.length === 0 && <p className="text-sm text-text-muted">Sin actividad en la semana.</p>}
          <div className="grid md:grid-cols-2 gap-3">
            {d.semana.datos.marcas.map((m) => (
              <div key={m.marca} className="rounded-lg border border-border p-3">
                <p className="text-sm font-medium">{m.marca}</p>
                <p className="text-xs text-text-muted">{m.respuestas} respuestas ({m.error} con error, {m.floja} flojas, {m.buena} buenas) · {m.ignorados} sin responder · {m.fallos} rechazadas por Meta</p>
                {m.preguntas.length > 0 && <><p className="text-xs font-medium mt-2">Lo que más preguntan</p>
                  <ul className="text-xs text-text-muted list-disc pl-4">{m.preguntas.map((p, k) => <li key={k}>{p.pregunta} ({p.veces})</li>)}</ul></>}
                {m.falta_en_ficha.length > 0 && <><p className="text-xs font-medium mt-2">Para sumar a «Qué hace la marca» (completa el [DATO])</p>
                  <ul className="text-xs text-text-muted list-disc pl-4">{m.falta_en_ficha.map((p, k) => <li key={k}>{p}</li>)}</ul></>}
                {m.mejores.length > 0 && <><p className="text-xs font-medium mt-2">Respuestas buenas para la ficha</p>
                  <ul className="text-xs text-text-muted list-disc pl-4">{m.mejores.map((p, k) => <li key={k}>«{p}»</li>)}</ul></>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
