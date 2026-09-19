'use client'

import { useCallback, useEffect, useState } from 'react'
import { addMonths, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowDownRight, ArrowUpRight, Check, ExternalLink, Loader2, Plus, RefreshCw, Trash2, Wand2, X } from 'lucide-react'
import { accionEstrategia, fetchEstrategia } from '@/lib/api'
import { toast } from '@/lib/toast'
import { LINEAS, ORIGENES, TIPOS } from './constantes'

export type SubEstrategia = 'plan' | 'competencia' | 'informe'

const CATEGORIAS: Record<string, string> = {
  inmobiliario: 'Inmobiliaria', cargotectura: 'Cargotectura', marca_personal: 'Marca personal', referente: 'Referente',
}
const ESTADO_PLAN: Record<string, { label: string; chip: string }> = {
  generando: { label: 'El Director está trabajando', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  borrador: { label: 'Esperando tu aprobación', chip: 'bg-amber-50 text-amber-800 border-amber-300' },
  aprobado: { label: 'Aprobado', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  descartado: { label: 'Descartado', chip: 'bg-gray-50 text-gray-500 border-gray-200' },
  error: { label: 'Error', chip: 'bg-red-50 text-red-700 border-red-200' },
}

const n = (v: any) => (v === null || v === undefined ? '—' : Number(v).toLocaleString('es-EC'))

export function EstrategiaPanel({ sub }: { sub: SubEstrategia }) {
  const [mesPlan, setMesPlan] = useState(format(addMonths(new Date(), 1), 'yyyy-MM'))
  const [datos, setDatos] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [comentarios, setComentarios] = useState('')
  const [aprobarPiezas, setAprobarPiezas] = useState(true)
  const [nuevo, setNuevo] = useState({ nombre: '', instagram: '', categoria: 'inmobiliario' })

  const cargar = useCallback(async () => {
    try { setDatos(await fetchEstrategia(mesPlan)) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [mesPlan])

  useEffect(() => { setCargando(true); cargar() }, [cargar])
  useEffect(() => {
    if (datos?.plan?.estado !== 'generando') return
    const t = setInterval(cargar, 15000)
    return () => clearInterval(t)
  }, [datos?.plan?.estado, cargar])

  async function accion(nombre: string, extra: Record<string, unknown>, mensaje: string) {
    setOcupado(nombre)
    try { await accionEstrategia(nombre, extra); toast.success(mensaje); await cargar() } catch (e: any) { toast.error(e.message) }
    setOcupado(null)
  }

  if (cargando || !datos) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-text-muted" /></div>

  const plan = datos.plan
  const nombreMes = format(new Date(`${mesPlan}-15`), 'MMMM yyyy', { locale: es })
  const card = 'bg-white rounded-xl border border-border'

  if (sub === 'plan') {
    const est = plan ? ESTADO_PLAN[plan.estado] || ESTADO_PLAN.borrador : null
    const piezas: any[] = plan?.piezas || []
    return (
      <div className="space-y-4">
        <div className={`${card} p-4 flex flex-wrap items-center gap-3 justify-between`}>
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-muted">Plan de</span>
            <select value={mesPlan} onChange={(e) => setMesPlan(e.target.value)} className="rounded-lg border border-border px-3 py-1.5 text-sm capitalize">
              {[0, 1, 2].map((i) => {
                const m = format(addMonths(new Date(), i), 'yyyy-MM')
                return <option key={m} value={m}>{format(addMonths(new Date(), i), 'MMMM yyyy', { locale: es })}</option>
              })}
            </select>
            {est && <span className={`text-xs border rounded-full px-2 py-0.5 ${est.chip}`}>{est.label}</span>}
          </div>
          {(!plan || ['borrador', 'error', 'descartado'].includes(plan.estado)) && (
            <button disabled={!!ocupado} onClick={() => accion('generar_plan', { mes: mesPlan }, 'El Director empezó a investigar y planificar (tarda 2–4 min)')}
              className="flex items-center gap-2 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
              {ocupado === 'generar_plan' ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
              {plan ? 'Generar de nuevo' : `Generar plan de ${nombreMes}`}
            </button>
          )}
        </div>

        {!plan && (
          <div className={`${card} p-10 text-center text-sm text-text-muted`}>
            El Director revisará a tu competencia, tus métricas, las tendencias del mercado y las fechas clave, y te propondrá el calendario completo de {nombreMes}.
          </div>
        )}
        {plan?.estado === 'generando' && (
          <div className={`${card} p-10 text-center text-sm text-text-muted flex flex-col items-center gap-3`}>
            <Loader2 className="animate-spin text-accent" size={28} />
            Investigando mercado y competencia, y armando el calendario… esta página se actualiza sola.
          </div>
        )}
        {plan?.estado === 'error' && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{plan.error_mensaje}</div>
        )}

        {plan && ['borrador', 'aprobado'].includes(plan.estado) && (
          <>
            <div className="grid lg:grid-cols-3 gap-4">
              <div className={`${card} p-5 lg:col-span-2`}>
                <h3 className="font-semibold mb-2">Estrategia</h3>
                <p className="text-sm whitespace-pre-line leading-relaxed">{plan.resumen}</p>
              </div>
              <div className={`${card} p-5 space-y-3`}>
                <div>
                  <h3 className="font-semibold mb-1">Objetivos</h3>
                  <ul className="text-sm list-disc pl-4 space-y-1">{(plan.objetivos || []).map((o: string) => <li key={o}>{o}</li>)}</ul>
                </div>
                <div className="text-sm border-t border-border pt-3">
                  <p><b>{piezas.length}</b> piezas · <b>~{n(plan.creditos_estimados)}</b> créditos</p>
                  <p className="text-xs text-text-muted">Disponibles al planificar: {n(Math.floor(plan.investigacion?.creditos_disponibles || 0))}</p>
                </div>
              </div>
            </div>

            {!!plan.investigacion?.aprendizajes_competencia?.length && (
              <div className={`${card} p-5`}>
                <h3 className="font-semibold mb-2">Lo que aprendimos de la competencia</h3>
                <ul className="text-sm list-disc pl-4 space-y-1">{plan.investigacion.aprendizajes_competencia.map((a: string) => <li key={a}>{a}</li>)}</ul>
              </div>
            )}

            <div className={`${card} overflow-x-auto`}>
              <table className="w-full text-sm">
                <thead className="text-xs text-text-muted border-b border-border">
                  <tr>{['Fecha', 'Formato', 'Línea', 'Origen', 'Tema', 'Créditos', ''].map((h) => <th key={h} className="text-left font-medium px-3 py-2">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {piezas.map((p, i) => (
                    <tr key={`${p.fecha}-${i}`} className="align-top">
                      <td className="px-3 py-2 whitespace-nowrap capitalize">{format(new Date(`${p.fecha}T12:00:00`), 'EEE d', { locale: es })} · {p.hora}</td>
                      <td className="px-3 py-2">{TIPOS[p.tipo as keyof typeof TIPOS] || p.tipo}{p.tipo === 'reel' ? ` ${p.duracion}s` : ''}</td>
                      <td className="px-3 py-2">{LINEAS[p.linea as keyof typeof LINEAS] || p.linea}</td>
                      <td className="px-3 py-2">{ORIGENES.find((o) => o.id === p.origen)?.titulo || p.origen}</td>
                      <td className="px-3 py-2 min-w-[240px]"><p className="font-medium">{p.tema}</p><p className="text-xs text-text-muted">{p.fuente_nombre}</p></td>
                      <td className="px-3 py-2">{p.creditos}</td>
                      <td className="px-3 py-2">
                        {plan.estado === 'borrador' && (
                          <button onClick={() => accion('quitar_pieza_plan', { id: plan.id, indice: i }, 'Pieza quitada del plan')}
                            className="p-1 rounded text-text-muted hover:text-red-600 hover:bg-red-50" aria-label="Quitar"><X size={14} /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {plan.estado === 'borrador' ? (
              <div className={`${card} p-5 space-y-3`}>
                <textarea value={comentarios} onChange={(e) => setComentarios(e.target.value)} rows={2}
                  placeholder="¿Algo que cambiar? Ej. más cargotectura, menos UGC, enfócate en Cumbayá…"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm" />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={aprobarPiezas} onChange={(e) => setAprobarPiezas(e.target.checked)} />
                    Quiero aprobar cada pieza antes de publicarla
                  </label>
                  <div className="flex gap-2 ml-auto">
                    <button disabled={!comentarios.trim() || !!ocupado}
                      onClick={() => accion('generar_plan', { mes: mesPlan, comentarios }, 'Regenerando el plan con tus ajustes')}
                      className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-alt disabled:opacity-40">
                      <RefreshCw size={15} /> Pedir ajustes
                    </button>
                    <button disabled={!!ocupado} onClick={() => accion('descartar_plan', { id: plan.id }, 'Plan descartado')}
                      className="rounded-lg px-4 py-2 text-sm text-red-600 hover:bg-red-50">Descartar</button>
                    <button disabled={!!ocupado || !piezas.length}
                      onClick={() => accion('aprobar_plan', { id: plan.id, requiere_aprobacion_piezas: aprobarPiezas }, `Plan aprobado: ${piezas.length} piezas al calendario`)}
                      className="flex items-center gap-2 rounded-lg bg-accent text-white px-5 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
                      {ocupado === 'aprobar_plan' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Aprobar plan
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-emerald-700">
                Aprobado el {new Date(plan.aprobado_at).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}: sus piezas ya están en el calendario de Contenido IA.
              </p>
            )}
          </>
        )}
      </div>
    )
  }

  if (sub === 'competencia') {
    const cuentas = [{ instagram: datos.cuenta_propia, nombre: 'Tu cuenta', categoria: 'propia', id: null }, ...(datos.competidores || [])]
    return (
      <div className="space-y-4">
        <div className={`${card} p-4 flex flex-wrap items-end gap-3`}>
          <input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Nombre"
            className="rounded-lg border border-border px-3 py-2 text-sm flex-1 min-w-[160px]" />
          <input value={nuevo.instagram} onChange={(e) => setNuevo({ ...nuevo, instagram: e.target.value })} placeholder="@usuario de Instagram"
            className="rounded-lg border border-border px-3 py-2 text-sm flex-1 min-w-[160px]" />
          <select value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })} className="rounded-lg border border-border px-3 py-2 text-sm">
            {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button disabled={!!ocupado} onClick={() => accion('agregar_competidor', nuevo, 'Competidor agregado; sus métricas llegan en la próxima actualización')
            .then(() => setNuevo({ nombre: '', instagram: '', categoria: 'inmobiliario' }))}
            className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-alt"><Plus size={15} /> Agregar</button>
          <button disabled={!!ocupado} onClick={() => accion('actualizar_metricas', {}, 'Actualizando métricas (tarda ~1 min)')}
            className="flex items-center gap-2 rounded-lg bg-accent text-white px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {ocupado === 'actualizar_metricas' ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Actualizar métricas
          </button>
        </div>

        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead className="text-xs text-text-muted border-b border-border">
              <tr>{['Cuenta', 'Categoría', 'Seguidores', 'Posts/semana', 'Interacción media', '% reels', 'Mejor post', ''].map((h) => <th key={h} className="text-left font-medium px-3 py-2">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cuentas.map((c: any) => {
                const m = datos.metricas?.[c.instagram]?.actual
                const ant = datos.metricas?.[c.instagram]?.anterior
                const delta = m?.seguidores && ant?.seguidores ? m.seguidores - ant.seguidores : null
                const total = m?.formatos ? Object.values(m.formatos as Record<string, number>).reduce((a, b) => a + b, 0) : 0
                const top = m?.top_posts?.[0]
                return (
                  <tr key={c.instagram} className={c.categoria === 'propia' ? 'bg-accent/5' : ''}>
                    <td className="px-3 py-2">
                      <a href={`https://instagram.com/${c.instagram}`} target="_blank" rel="noreferrer" className="font-medium hover:text-accent">{c.nombre}</a>
                      <p className="text-xs text-text-muted">@{c.instagram}</p>
                    </td>
                    <td className="px-3 py-2">{c.categoria === 'propia' ? '—' : CATEGORIAS[c.categoria]}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {m?.error ? <span className="text-xs text-red-600">No se pudo leer</span> : n(m?.seguidores)}
                      {delta !== null && delta !== 0 && (
                        <span className={`ml-1 inline-flex items-center text-xs ${delta > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {delta > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{n(Math.abs(delta))}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">{n(m?.posts_por_semana)}</td>
                    <td className="px-3 py-2">{n(m?.engagement_promedio)}</td>
                    <td className="px-3 py-2">{total ? `${Math.round(((m.formatos.REELS || 0) / total) * 100)}%` : '—'}</td>
                    <td className="px-3 py-2">
                      {top?.permalink ? <a href={top.permalink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent text-xs">{n((top.likes || 0) + (top.comentarios || 0))} interacciones <ExternalLink size={11} /></a> : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {c.id && <button onClick={() => confirm(`¿Dejar de vigilar a ${c.nombre}?`) && accion('quitar_competidor', { id: c.id }, 'Competidor quitado')}
                        className="p-1 rounded text-text-muted hover:text-red-600 hover:bg-red-50" aria-label="Quitar"><Trash2 size={14} /></button>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-text-muted">Datos públicos leídos con la API oficial de Meta (Business Discovery). Solo funciona con cuentas de empresa o creador.</p>
      </div>
    )
  }

  const hist: any[] = datos.historial_propio || []
  const inf = plan?.informe_mes_anterior
  const tend = plan?.investigacion?.tendencias
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className={`${card} p-5`}>
        <h3 className="font-semibold mb-3">Tu cuenta @{datos.cuenta_propia}</h3>
        {hist.length === 0 ? <p className="text-sm text-text-muted">Aún no hay mediciones. Pulsa "Actualizar métricas" en Competencia.</p> : (
          <table className="w-full text-sm">
            <thead className="text-xs text-text-muted"><tr><th className="text-left font-medium py-1">Fecha</th><th className="text-left font-medium">Seguidores</th><th className="text-left font-medium">Interacción media</th></tr></thead>
            <tbody>{hist.slice(-10).map((h) => <tr key={h.fecha}><td className="py-1">{h.fecha}</td><td>{n(h.seguidores)}</td><td>{n(h.engagement_promedio)}</td></tr>)}</tbody>
          </table>
        )}
      </div>
      <div className={`${card} p-5`}>
        <h3 className="font-semibold mb-3">Mes anterior {inf?.mes ? `(${inf.mes})` : ''}</h3>
        {!inf ? <p className="text-sm text-text-muted">El informe se arma al generar el Plan del Mes.</p> : (
          <ul className="text-sm space-y-1">
            <li>Seguidores: {n(inf.seguidores_inicio)} → {n(inf.seguidores_fin)} ({inf.crecimiento_seguidores >= 0 ? '+' : ''}{n(inf.crecimiento_seguidores)})</li>
            <li>Interacción media actual: {n(inf.engagement_promedio_actual)}</li>
            <li>Piezas: {Object.entries(inf.piezas_por_estado || {}).map(([k, v]) => `${k} ${v}`).join(' · ') || '—'}</li>
          </ul>
        )}
      </div>
      {tend && (
        <div className={`${card} p-5 lg:col-span-2 space-y-3`}>
          <h3 className="font-semibold">Tendencias y fechas clave de {nombreMes}</h3>
          {[['Mercado', tend.mercado], ['Cargotectura', tend.cargotectura], ['Contenido que funciona', tend.tendencias_contenido]].map(([t, l]: any) =>
            l?.length ? <div key={t}><p className="text-xs font-medium text-text-muted">{t}</p><ul className="text-sm list-disc pl-4">{l.map((x: string) => <li key={x}>{x}</li>)}</ul></div> : null)}
          {!!tend.fechas_clave?.length && (
            <div><p className="text-xs font-medium text-text-muted">Fechas clave</p>
              <ul className="text-sm list-disc pl-4">{tend.fechas_clave.map((f: any) => <li key={f.fecha + f.evento}>{f.fecha}: {f.evento}</li>)}</ul></div>
          )}
          {!!tend.fuentes?.length && <p className="text-xs text-text-muted break-all">Fuentes: {tend.fuentes.slice(0, 6).join(' · ')}</p>}
        </div>
      )}
    </div>
  )
}
