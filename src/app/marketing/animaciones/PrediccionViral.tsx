'use client'

// Predicción del modelo de viralidad propio (docs/50-clipping-y-yapping.md §7) para una pieza, antes de aprobarla. Sirve para reels,
// carruseles, clips y yapping. Si el modelo de un resultado no le gana a la base en la validación, no se muestra su cifra: se dice por qué.
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { accionContenidoIA } from '@/lib/api'
import { OBJETIVOS, type Prediccion } from '@/lib/marketing/modelo-viral'

const x2 = (v: number) => `${v.toLocaleString('es-EC', { maximumFractionDigits: v < 10 ? 1 : 0 })}×`
const n2 = (v: number, d = 1) => v.toLocaleString('es-EC', { maximumFractionDigits: d })
function cifra(o: string, v: number) {
  if (o === 'alcance') return `≈ ${n2(v, 0)} personas`
  if (o === 'compartidos' || o === 'guardados') return `≈ ${n2(v * 100, 2)} por cada 100 de alcance`
  if (o === 'seg_promedio') return `≈ ${n2(v)} s vistos en promedio`
  if (o === 'salto_pct') return `≈ ${n2(v, 0)} % lo salta`
  return ''
}

export function PrediccionViral({ id }: { id: string }) {
  const [d, setD] = useState<{ modelo: { entrenado_at: string; piezas: number; desde: string; hasta: string } | null; predicciones?: Prediccion[] } | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { setD(null); accionContenidoIA('prediccion_viral', { id }).then(setD).catch((e) => setError((e as Error).message)) }, [id])

  return (
    <section className="rounded-xl border border-border bg-white p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold">Qué se espera de esta pieza <Ayuda termino="modelo_viral" /></h3>
      {error && <p className="text-xs text-red-700">{error}</p>}
      {!d && !error && <p className="text-xs text-text-muted"><Loader2 size={12} className="mr-1 inline animate-spin" />Calculando…</p>}
      {d && !d.modelo && <p className="text-xs text-text-muted">El modelo todavía no se ha entrenado. Se entrena solo cada lunes con los resultados reales de las piezas publicadas.</p>}
      {d?.modelo && (
        <>
          <p className="mb-3 text-[11px] text-text-muted">Modelo entrenado el {new Date(d.modelo.entrenado_at).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium' })} con {d.modelo.piezas} piezas publicadas entre el {new Date(d.modelo.desde).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })} y el {new Date(d.modelo.hasta).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}. Compara con la mediana de su cuenta y formato.</p>
          {!d.predicciones?.length && <p className="text-xs text-text-muted">Para este tipo de pieza todavía no hay suficientes publicadas con resultado.</p>}
          <ul className="grid gap-3">
            {(d.predicciones || []).map((p) => {
              const o = OBJETIVOS.find((x) => x.id === p.objetivo)!, v = p.validacion
              return (
                <li key={p.objetivo} className="text-xs">
                  <p className="font-medium">{o.nombre}{o.menor_mejor ? ' (menos es mejor)' : ''}</p>
                  {p.usar ? (
                    <>
                      <p className="mt-0.5"><b>{x2(p.veces)} la mediana de la cuenta</b>{p.mediana != null ? ` (${cifra(p.objetivo, p.veces * p.mediana)})` : ''} · rango probable entre {x2(p.rango[0])} y {x2(p.rango[1])} (en la prueba, el resultado real cayó dentro del rango el {n2(v.cobertura, 0)} % de las veces)</p>
                      {p.sube.length > 0 && <p className={`mt-0.5 ${o.menor_mejor ? 'text-red-700' : 'text-emerald-700'}`}>{o.menor_mejor ? 'Lo empeora' : 'Lo sube'}: {p.sube.map((s) => `${s.nombre} (${x2(s.veces)})`).join(' · ')}</p>}
                      {p.baja.length > 0 && <p className={`mt-0.5 ${o.menor_mejor ? 'text-emerald-700' : 'text-red-700'}`}>{o.menor_mejor ? 'Lo mejora' : 'Lo baja'}: {p.baja.map((s) => `${s.nombre} (${x2(s.veces)})`).join(' · ')}</p>}
                    </>
                  ) : <p className="mt-0.5 text-text-muted">No se predice: {p.motivo.charAt(0).toLowerCase() + p.motivo.slice(1)}. No lo uses para decidir.</p>}
                  <details className="mt-0.5 text-[11px] text-text-muted"><summary className="cursor-pointer">Cómo le fue en la prueba</summary>
                    <p className="mt-0.5">Probado en {v.piezas_prueba} piezas de {v.semanas} semanas, prediciendo cada semana solo con lo anterior. Ordena las piezas con correlación {n2(v.orden_modelo, 2)} (la base, {n2(v.orden_base, 2)}); se equivoca en promedio {x2(Math.exp(v.error_modelo))} (la base, {x2(Math.exp(v.error_base))}); el rango acertó en el {n2(v.cobertura, 0)} % de las piezas. La base es la mediana del estilo en su cuenta.</p>
                  </details>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
