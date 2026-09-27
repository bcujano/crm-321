'use client'

// Registro de los cálculos del simulador, dentro del CRM.
//
// Byron: "me gustaría tener un registro de los registros… quiero poder ver las cotizaciones
// realizadas o cálculos realizados". El simulador es la puerta de entrada de los inversionistas
// y hasta ahora no quedaba rastro de con qué números se fue cada uno.
//
// Aquí también vive el botón que actualiza las fuentes de ocupación y tarifa, porque es donde se
// ve el efecto: son los dos números que sostienen toda la proyección.

import { useCallback, useEffect, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { toast } from '@/lib/toast'
import { useAuth } from '@/lib/auth-context'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })

export default function RegistroSimulaciones() {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<any>(null)
  const [ocupado, setOcupado] = useState(false)
  // Qué ciudades medir. Las 19 de golpe cuestan ~$0,95; casi siempre solo interesan unas pocas.
  const [sel, setSel] = useState<string[]>([])

  const cargar = useCallback(async () => {
    try {
      const r = await fetch('/api/simulador', { headers: { 'Content-Type': 'application/json' } })
      if (r.ok) setD(await r.json())
    } catch { /* si falla, la pantalla del simulador sigue funcionando */ }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function actualizarFuentes() {
    setOcupado(true)
    try {
      const r = await fetch('/api/simulador', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'fuentes', ciudades: sel }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No se pudo')
      toast.success('Fuentes de ocupación y tarifa actualizadas')
      cargar()
    } catch (e: any) { toast.error(e.message) }
    setOcupado(false)
  }

  if (!d) return null
  const r = d.resumen || {}
  const sim = d.simulaciones || []
  const fuentes = d.fuentes || []

  return (
    <div className="space-y-4 mt-8">
      <div className="bg-white rounded-xl border border-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-1">
          <p className="eyebrow">De dónde salen la ocupación y la tarifa</p>
          {isAdmin && (
            <button onClick={actualizarFuentes} disabled={ocupado}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:border-accent disabled:opacity-50">
              {ocupado ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              {sel.length ? `Medir ${sel.length} ciudad(es) (~$${(sel.length * 0.05).toFixed(2)})` : `Medir todas (~$${((d.ciudades?.length || 19) * 0.05).toFixed(2)})`}
            </button>
          )}
        </div>
        {!!(d.ciudades || []).length && (
          <div className="mb-3">
            <p className="text-xs text-text-muted mb-1.5">
              Elige qué ciudades medir. Cada una cuesta <b className="text-text">~$0,05</b> y guarda una medición
              nueva; con tres o cuatro mediciones el número ya tiene rango y aguanta una pregunta.
              Sin seleccionar ninguna, se miden todas.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(d.ciudades || []).map((c: any) => {
                const on = sel.includes(c.id)
                const tiene = fuentes.some((f: any) => f.clave === `turismo_ocupacion_${c.id}`)
                return (
                  <button key={c.id} onClick={() => setSel(on ? sel.filter((x) => x !== c.id) : [...sel, c.id])}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                      on ? 'border-accent bg-accent/10 text-accent' : 'border-border text-text-muted hover:border-accent/50'}`}>
                    {c.label}{tiene ? ' · medida' : ''}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {fuentes.length === 0 ? (
          <p className="text-xs text-amber-700">
            <b>Todavía no hay ocupación ni tarifa investigadas.</b> Mientras tanto el simulador usa los valores
            por defecto que trae escritos —65 % en playa, 55 % en sierra, 50 % en oriente— que{' '}
            <b>no tienen fuente verificada</b>. Sirven para que alguien juegue con la calculadora, pero{' '}
            <b>no los presentes como cifra firme en una reunión</b>. Pulsa «Actualizar fuentes» para traer
            datos con cita.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[520px]">
              <thead><tr className="text-left text-text-muted border-b border-border">
                <th className="pb-2">Dato</th><th className="pb-2 text-right">Mediana (rango)</th><th className="pb-2">Mediciones</th><th className="pb-2">Última fuente</th>
              </tr></thead>
              <tbody>
                {Object.values(fuentes.reduce((acc: any, f: any) => {
                  // Se agrupa por serie: cada búsqueda cae en una fuente distinta y el valor se mueve,
                  // así que lo que vale es la mediana con su rango, no la última lectura suelta.
                  const g = acc[f.clave] || (acc[f.clave] = { clave: f.clave, nombre: f.nombre, unidad: f.unidad, vals: [] as number[], ultimo: f })
                  g.vals.push(Number(f.valor))
                  if (String(f.periodo) >= String(g.ultimo.periodo)) g.ultimo = f
                  return acc
                }, {})).map((g: any) => {
                  const v = g.vals.filter((x: number) => x > 0).sort((a: number, b: number) => a - b)
                  const m = Math.floor(v.length / 2)
                  const med = v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
                  const suf = g.unidad === '%' ? ' %' : g.unidad === 'USD' ? ' USD' : ''
                  return (
                    <tr key={g.clave} className="border-b border-border last:border-0">
                      <td className="py-1.5">{g.nombre}</td>
                      <td className="py-1.5 text-right tabular-nums font-medium">
                        {Number(med.toFixed(1))}{suf}
                        {v.length > 1 && <span className="text-text-muted font-normal"> ({v[0]}–{v[v.length - 1]})</span>}
                      </td>
                      <td className="py-1.5 text-text-muted">{v.length} medición{v.length === 1 ? '' : 'es'} · última {g.ultimo.periodo}</td>
                      <td className="py-1.5 text-text-muted">{String(g.ultimo.fuente || '').replace('Investigación web con citas · ', '').slice(0, 60)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="text-[11px] text-text-muted mt-2">
              Cada cifra se guardó solo si venía con fuente y dentro de un rango creíble (ocupación 5–95 %,
              tarifa 15–500 USD). <b className="text-text">Si una zona no aparece, es que la búsqueda no encontró un
              dato con fuente y preferimos no inventarlo.</b>{' '}
              <b className="text-text">Cada vez que actualizas se guarda una medición nueva</b>, no se pisa la
              anterior: una sola búsqueda web se mueve entre corridas, así que lo que se usa es la mediana
              y lo que se enseña es el rango. Con tres o cuatro mediciones el número ya aguanta una pregunta.
            </p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-border p-5">
        <p className="eyebrow mb-1">Cálculos hechos en el simulador</p>
        <p className="text-xs text-text-muted mb-3">
          Cada vez que alguien corre el simulador —aquí dentro o en la calculadora pública— queda el cálculo
          con sus números. <b className="text-text">Sirve para saber qué está buscando la gente</b>: qué unidad,
          en qué zona y con cuánta plata. Eso decide qué producto conviene tener listo y de qué hablar en la
          próxima llamada.
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[
            ['Cálculos', r.total ?? 0],
            ['Terminaron en lead', r.con_lead ?? 0],
            ['Inversión mediana', r.inversion_mediana ? usd(r.inversion_mediana) : '—'],
            ['Lo más simulado', r.unidad_mas_simulada ? `${r.unidad_mas_simulada[0]} (${r.unidad_mas_simulada[1]})` : '—'],
          ].map(([k, v]) => (
            <div key={String(k)} className="rounded-lg border border-border p-3">
              <p className="eyebrow">{k}</p>
              <p className="text-lg font-semibold tabular-nums mt-0.5">{v as any}</p>
            </div>
          ))}
        </div>
        {sim.length === 0 ? (
          <p className="text-sm text-text-muted">
            Todavía no hay cálculos guardados. Se empiezan a registrar desde ahora, cada vez que alguien use
            el simulador.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[640px]">
              <thead><tr className="text-left text-text-muted border-b border-border">
                <th className="pb-2">Cuándo</th><th className="pb-2">Unidad</th><th className="pb-2">Zona</th>
                <th className="pb-2 text-right">Inversión</th><th className="pb-2 text-right">ROI anual</th><th className="pb-2">Quién</th>
              </tr></thead>
              <tbody>
                {sim.slice(0, 30).map((x: any) => (
                  <tr key={x.id} className="border-b border-border last:border-0">
                    <td className="py-1.5 text-text-muted">{new Date(x.created_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="py-1.5">{x.datos?.unidad || '—'}</td>
                    <td className="py-1.5 text-text-muted">{x.datos?.zona || '—'}</td>
                    <td className="py-1.5 text-right tabular-nums">{usd(x.valor_sugerido)}</td>
                    <td className="py-1.5 text-right tabular-nums">{x.resultados?.roi_anual_pct != null ? `${Number(x.resultados.roi_anual_pct).toFixed(1)} %` : '—'}</td>
                    <td className="py-1.5 text-text-muted">{x.datos?.agente || (x.lead_id ? 'cliente' : 'público')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
