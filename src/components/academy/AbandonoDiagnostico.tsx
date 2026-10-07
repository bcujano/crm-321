'use client'

// Panel de Academy: en qué pregunta del diagnóstico se queda cada persona. Cuenta desde que existe el registro de pasos.
import { useEffect, useState } from 'react'
import Ayuda from '@/components/Ayuda'
import { acaFetch } from '@/lib/academy/cliente'

interface Fila { curso_id: string; titulo: string; personas: number; completaron: number; preguntas: { id: string; texto: string; llegaron: number }[] }

export default function AbandonoDiagnostico() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  useEffect(() => { acaFetch<{ cursos: Fila[] }>('/api/academy/abandono').then((r) => setFilas(r.cursos)).catch(() => setFilas([])) }, [])
  const con = (filas || []).filter((f) => f.preguntas.some((p) => p.llegaron > 0)).slice(0, 3)
  return (
    <section className="rounded-2xl border border-border bg-white p-6">
      <h2 className="mb-1 flex items-center gap-1.5 text-base font-semibold">Dónde abandonan el diagnóstico <Ayuda termino="abandono_diagnostico" /></h2>
      <p className="mb-4 text-xs text-text-muted">Personas que llegaron a cada pregunta y cuántas lo terminaron. Cuenta desde que se activó el registro: las personas anteriores no aparecen.</p>
      {filas === null ? <p className="text-sm text-text-muted">Cargando…</p> : !con.length ? <p className="text-sm text-text-muted">Todavía no hay datos: aparecerán con las próximas personas que entren a una landing.</p> : (
        <div className="grid gap-5">
          {con.map((f) => {
            const base = Math.max(1, f.preguntas[0]?.llegaron || f.personas)
            return (
              <div key={f.curso_id}>
                <p className="mb-2 text-sm font-medium">{f.titulo}</p>
                <div className="grid gap-2">
                  {[...f.preguntas.map((p) => ({ k: p.id, n: p.texto.replace(/[¿?]/g, ''), v: p.llegaron })), { k: 'fin', n: 'Terminaron el diagnóstico', v: f.completaron }].map((x, i, a) => (
                    <div key={x.k} className="grid items-center gap-3 text-xs" style={{ gridTemplateColumns: 'minmax(0,1fr) 120px 64px' }}>
                      <span className="truncate text-text-muted" title={x.n}>{x.n}</span>
                      <div className="h-2 rounded-full bg-surface-alt"><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.min(100, (x.v / base) * 100)}%` }} /></div>
                      <b className="text-right tabular-nums">{x.v}{i > 0 && a[i - 1].v > 0 && x.v < a[i - 1].v ? <span className="ml-1 font-normal text-amber-700">−{Math.round((1 - x.v / a[i - 1].v) * 100)}%</span> : null}</b>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
