'use client'

// CRUCE DE DATOS 321 · el sitio donde dos herramientas se juntan y aparece una decisión.
//
// Byron, 2026-09-27: «necesito un lugar para cruce de data, con criterios ya establecidos o
// científicamente o por fórmulas de cálculos en la industria inmobiliaria… y que me dirija aquí
// cuando alguna data me sugiera cruzar algo con algo, con la data ya cargada y los resultados en la
// pantalla».
//
// Por eso: se entra por `/cruce?c=<id>` desde cualquier lectura del CRM y el cruce ya viene calculado,
// sin pedirle nada al usuario. Las fórmulas y los criterios viven en `lib/cruces.ts`, a la vista, y
// **ninguna cuenta la hace un modelo de lenguaje**.

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Loader2, Shuffle, RefreshCw } from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { PageHeader, Kpi } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { CRUCES, cruce as buscarCruce, respaldo, tieneEnlace, type Contexto, type DatosCruce, type Resultado } from '@/lib/cruces'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

const COLOR = { verde: '#10b981', ambar: '#f59e0b', rojo: '#ef4444', gris: '#64748b' }

export default function CrucePage() {
  const params = useSearchParams()
  const [datos, setDatos] = useState<DatosCruce | null>(null)
  const [cargando, setCargando] = useState(true)
  const [elegido, setElegido] = useState<string>(CRUCES[0].id)

  // El cruce llega por la URL cuando se entra desde la lectura de otra pantalla.
  useEffect(() => {
    const c = params.get('c')
    if (c && buscarCruce(c)) setElegido(c)
  }, [params])

  // Y con él puede llegar el CASO CONCRETO que esa pantalla quiere cruzar: el suelo y el COS de un
  // lote, el presupuesto de un lead, el precio de una ficha. Sin esto el cruce razona con promedios;
  // con esto responde sobre lo que el usuario tiene delante.
  const num = (k: string) => (params.get(k) ? Number(params.get(k)) : undefined)
  const contexto: Contexto | undefined = params.get('origen') || params.get('etiqueta')
    ? {
        origen: params.get('origen') || undefined,
        etiqueta: params.get('etiqueta') || undefined,
        presupuesto: num('presupuesto'),
        suelo_m2: num('suelo'),
        cos_total_pct: num('cos'),
        venta_m2: num('venta'),
        arriendo_m2: num('arriendo'),
      }
    : undefined

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const res = await fetch('/api/cruce', { headers: await getAuthHeaders() })
      const d = await res.json()
      if (!res.ok) throw new Error(d?.error || 'No se pudo cargar')
      setDatos(d)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cargar')
    }
    setCargando(false)
  }, [])

  useEffect(() => { void cargar() }, [cargar])

  const c = buscarCruce(elegido) || CRUCES[0]
  const r: Resultado | null = datos ? c.calcular({ ...datos, contexto }) : null
  // De dónde salió cada precio de zona. Se muestra completo: un número sin origen no se discute.
  const origenes = (datos?.sectores || [])
    .filter((x) => x.tipo === 'venta' && x.precio_m2 > 0)
    .map((x) => ({ ...x, res: respaldo(x) }))
  const conSemaforo = r?.filas.filter((f) => f.semaforo !== 'gris') || []
  const aFavor = conSemaforo.filter((f) => f.semaforo === 'verde').length

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Dirección"
        title="Cruce de datos"
        subtitle="Las cuentas que solo aparecen al juntar dos herramientas: tu cartera contra el mercado, el suelo contra el precio de venta, el canal contra la venta. Cada cruce lleva su fórmula y el criterio con el que se juzga."
        actions={
          <button onClick={cargar} disabled={cargando}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-border rounded-lg hover:bg-surface-alt disabled:opacity-50">
            {cargando ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Actualizar
          </button>
        }
      />

      {/* Los cruces disponibles. Cada uno es una pregunta de negocio, no un nombre técnico. */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {CRUCES.map((x) => (
          <button key={x.id} onClick={() => setElegido(x.id)}
            className={`text-left rounded-xl border p-4 transition-colors ${
              x.id === elegido ? 'border-accent bg-accent/5' : 'border-border bg-white hover:bg-surface-alt'
            }`}>
            <p className="text-sm font-medium inline-flex items-center gap-1.5">
              <Shuffle size={13} className={x.id === elegido ? 'text-accent' : 'text-text-muted'} />
              {x.nombre}
            </p>
            <p className="text-xs text-text-muted mt-1">{x.pregunta}</p>
          </button>
        ))}
      </div>

      {contexto && (
        <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
          <p className="text-sm font-medium">
            Estás cruzando con {contexto.etiqueta ? <b>{contexto.etiqueta}</b> : 'un caso concreto'}
            {contexto.origen ? <> que te mandó <b>{contexto.origen}</b></> : null}
          </p>
          <p className="text-xs text-text-muted mt-1">
            Ese caso aparece marcado con ▸ arriba de la tabla y del gráfico, comparado contra el mercado.
            Para volver al promedio de tu cartera, entra a Cruce de datos desde la barra lateral.
          </p>
        </div>
      )}

      {cargando && !datos && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-accent" size={28} />
        </div>
      )}

      {r && (
        <>
          {/* Qué se está calculando y con qué criterio se juzga. Va arriba, antes del resultado:
              un número sin su regla no se puede discutir en una reunión. */}
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-2 inline-flex items-center gap-1">
              La cuenta <Ayuda termino="cruce_datos" />
            </p>
            <p className="text-sm font-medium">{c.pregunta}</p>
            <div className="grid md:grid-cols-3 gap-4 mt-3">
              <div>
                <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wide">Fórmula</p>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">{c.formula}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wide">Criterio</p>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">{c.criterio}</p>
                <p className="text-[11px] text-text-muted mt-1.5 italic">{c.fuente_criterio}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wide">De dónde salen los datos</p>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">{c.entradas}</p>
                <p className="text-[11px] text-text-muted mt-2 inline-flex flex-wrap items-center gap-2">
                  {c.terminos.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1">
                      <Ayuda termino={t} /> <span className="capitalize">{t.replace(/_/g, ' ')}</span>
                    </span>
                  ))}
                </p>
              </div>
            </div>
          </div>

          {r.faltantes.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-900">Con estos datos el cruce sale incompleto</p>
              <ul className="mt-1.5 space-y-1">
                {r.faltantes.map((f, i) => (
                  <li key={i} className="text-xs text-amber-900">· {f}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Kpi label="Filas cruzadas" value={String(r.filas.length)} hint={r.unidad} />
            {conSemaforo.length > 0 && (
              <>
                <Kpi label="Cumplen el criterio" value={String(aFavor)} tone="text-emerald-600"
                  hint={`de ${conSemaforo.length}`} />
                <Kpi label="No lo cumplen" value={String(conSemaforo.filter((f) => f.semaforo === 'rojo').length)}
                  tone="text-red-600" />
              </>
            )}
            <Kpi label="Tu cliente típico"
              value={datos?.leads.presupuesto_mediano ? '$' + datos.leads.presupuesto_mediano.toLocaleString('es-EC') : '—'}
              hint={`${datos?.leads.abiertos || 0} leads abiertos`} />
          </div>

          {/* La lectura del cruce, con el mismo bloque plegable del resto del CRM. */}
          <Lecturas
            abiertoPorDefecto
            titulo="¿Qué decisión sale de este cruce?"
            items={[
              {
                titulo: c.pregunta,
                texto: r.conclusion,
                fuente: c.entradas,
                tono: aFavor > 0 ? 'oportunidad' : 'dato',
                para: 'Dirección',
              },
              {
                titulo: 'Hasta dónde llega este cruce',
                texto: r.limite,
                fuente: c.fuente_criterio,
                tono: 'dato',
                para: 'Quien vaya a usarlo frente a un cliente o un banco',
              },
            ]}
          />

          {r.filas.length > 0 && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">{r.unidad}</p>
              <div style={{ width: '100%', height: Math.max(220, r.filas.length * 34) }}>
                <ResponsiveContainer>
                  <BarChart data={r.filas} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="etiqueta" width={130} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v) => [Number(v).toLocaleString('es-EC'), r.unidad] as [string, string]}
                      contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    />
                    <Bar dataKey="valor" radius={[0, 4, 4, 0]}>
                      {r.filas.map((f, i) => <Cell key={i} fill={COLOR[f.semaforo]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-[11px] text-text-muted">
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: COLOR.verde }} /> cumple el criterio</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: COLOR.ambar }} /> justo</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: COLOR.rojo }} /> no lo cumple</span>
              </div>
            </div>
          )}

          {origenes.length > 0 && (
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-1 inline-flex items-center gap-1">De dónde sale cada precio <Ayuda termino="fuente_precio" /></p>
              <p className="text-xs text-text-muted mb-3">
                Ningún precio de este CRM es una opinión. Aquí está la fuente de cada uno y cuántos anuncios
                hay detrás. <b className="text-text">Con menos de 30 anuncios el dato es un indicio</b>, no una
                medición, y no se usa para concluir.
              </p>
              <div className="grid md:grid-cols-2 gap-2">
                {origenes.map((o) => {
                  const url = (String(o.fuente).match(/https?:\/\/\S+/) || [])[0]
                  return (
                    <div key={o.sector} className="text-xs border border-border rounded-lg p-2.5">
                      <p className="font-medium capitalize">
                        {o.sector} · ${o.precio_m2.toLocaleString('es-EC')}/m²
                        <span className={`ml-1.5 text-[10px] rounded px-1.5 py-0.5 ${o.res.firme ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                          {o.res.etiqueta}
                        </span>
                      </p>
                      <p className="text-text-muted mt-1 break-words">
                        {String(o.fuente).replace(/https?:\/\/\S+/, '').replace(/ · $/, '') || 'sin fuente registrada'}
                        {o.periodo ? ` · medido ${o.periodo.slice(0, 7)}` : ''}
                      </p>
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline break-all">
                          {url.length > 70 ? url.slice(0, 70) + '…' : url}
                        </a>
                      )}
                      {!tieneEnlace(o.fuente) && (
                        <p className="text-amber-700 mt-1">Sin enlace: pendiente de volver a medir con cita.</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {r.filas.length > 0 && (
            <div className="bg-white rounded-xl border border-border p-5 overflow-x-auto">
              <p className="eyebrow mb-3">El detalle, para revisar la cuenta a mano</p>
              <table className="w-full text-xs min-w-[520px]">
                <thead>
                  <tr className="text-left text-text-muted border-b border-border">
                    <th className="pb-2">Zona o caso</th>
                    {Object.keys(r.filas[0].columnas).map((k) => (
                      <th key={k} className="pb-2 text-right">{k}</th>
                    ))}
                    <th className="pb-2 text-right">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {r.filas.map((f) => (
                    <tr key={f.etiqueta} className="border-b border-border last:border-0">
                      <td className="py-2 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: COLOR[f.semaforo] }} />
                          {f.etiqueta}
                        </span>
                      </td>
                      {Object.keys(r.filas[0].columnas).map((k) => (
                        <td key={k} className="text-right tabular-nums">{f.columnas[k] || '—'}</td>
                      ))}
                      <td className="text-right tabular-nums font-semibold">{f.valor.toLocaleString('es-EC')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
