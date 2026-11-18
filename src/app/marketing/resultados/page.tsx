'use client'

// MARKETING → RESULTADOS (R23). Byron: «métele todos los juguetes, quiero poder gerenciar el
// marketing desde aquí».
//
// Responde en una pantalla las cuatro preguntas de un gerente de marketing: cuánto se gastó y qué
// devolvió, qué se publicó y a quién llegó, por dónde entran los leads y cuáles avanzan, y si el plan
// del mes se está cumpliendo. Todo número sale de Meta o del CRM y lleva su origen; las lecturas son
// cuentas (`lib/marketing-resultados.ts`), ninguna la escribe un modelo de lenguaje.
//
// El informe de piezas de Post PRO sigue en /reportes/post-pro y se enlaza desde aquí.

import ListaPro from '@/components/ListaPro'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ExternalLink, Loader2, RefreshCw, FileText } from 'lucide-react'
import {
  Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { PageHeader, Kpi } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { QueFunciona } from './QueFunciona'
import { MetricasPiezas } from './MetricasPiezas'
import { DirectorMarketing } from './DirectorMarketing'
import { QuePiezasTraenClientes } from './QuePiezasTraenClientes'
import { getAuthHeaders } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import {
  fechaCorta, lecturaMarketing, nombreMes, serieMensual, totales, usd,
  type ResultadosMarketing,
} from '@/lib/marketing-resultados'

const n = (v: number | null | undefined) => (v === null || v === undefined ? '—' : Math.round(v).toLocaleString('es-EC'))
const pct = (v: number) => (v * 100).toLocaleString('es-EC', { maximumFractionDigits: 2 }) + ' %'

const ESTADOS: Record<string, string> = {
  publicado: 'Publicadas', pendiente: 'Listas para salir', por_generar: 'Por producir', generando: 'Produciéndose',
  propuesta: 'Propuestas', por_aprobar: 'Por aprobar', cancelado: 'Canceladas', fallido: 'Fallidas', publicando: 'Publicándose',
}
const ESTADO_PLAN: Record<string, string> = {
  borrador: 'Borrador', aprobado: 'Aprobado', generando: 'Armándose', error: 'Con error',
}

function Titulo({ children, termino }: { children: React.ReactNode; termino?: string }) {
  return (
    <h2 className="font-semibold text-sm flex items-center gap-1.5 mb-3">
      {children} {termino && <Ayuda termino={termino} />}
    </h2>
  )
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
      <AlertTriangle size={14} className="shrink-0 mt-0.5" /> <span>{children}</span>
    </p>
  )
}

export default function ResultadosMarketingPage() {
  const [datos, setDatos] = useState<ResultadosMarketing | null>(null)
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const res = await fetch('/api/marketing/resultados', { headers: await getAuthHeaders() })
      const d = await res.json()
      if (!res.ok) throw new Error(d?.error || 'No se pudo cargar')
      setDatos(d)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cargar')
    }
    setCargando(false)
  }, [])

  useEffect(() => { void cargar() }, [cargar])

  const lecturas = useMemo(() => (datos ? lecturaMarketing(datos) : []), [datos])
  const serie = useMemo(() => (datos ? serieMensual(datos) : []), [datos])
  const t = useMemo(() => (datos ? totales(datos) : null), [datos])

  if (cargando && !datos) {
    return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 size={28} className="animate-spin text-accent" /></div>
  }
  if (!datos || !t) return <div className="p-8 text-center text-text-muted">No se pudieron cargar los resultados.</div>

  const cuentaAds = datos.pauta.cuenta.replace('act_', '')

  return (
    <div className="max-w-6xl">
      <PageHeader
        eyebrow="Marketing"
        title="Resultados de marketing"
        subtitle="Lo que se gastó y qué devolvió, lo que se publicó y a quién llegó, por dónde entran los leads y si el plan del mes se cumple."
        actions={
          <>
            <Link href="/reportes/post-pro" className="px-3 py-2 text-xs font-medium rounded-lg border border-border bg-white hover:bg-gray-50 inline-flex items-center gap-1.5">
              <FileText size={14} /> Informe de piezas
            </Link>
            <button onClick={() => void cargar()} disabled={cargando}
              className="px-3 py-2 text-xs font-medium rounded-lg bg-accent text-white hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1.5">
              <RefreshCw size={14} className={cargando ? 'animate-spin' : ''} /> Actualizar
            </button>
          </>
        }
      />

      <Lecturas items={lecturas} />

      {/* ── KPI ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Kpi label="Gasto en Meta · 12 meses" value={datos.pauta.error ? '—' : usd(t.gasto, 2)}
          hint={<>{t.ultimoGasto ? `Último mes con pauta: ${nombreMes(t.ultimoGasto)}` : 'Sin pauta en el período'} <Ayuda termino="gasto_publicitario" /></>} />
        <Kpi label="Conversaciones iniciadas" value={datos.pauta.error ? '—' : n(t.conversaciones)}
          hint={<>{t.costoConversacion !== null ? `${usd(t.costoConversacion, 2)} cada una` : 'Sin conversaciones'} <Ayuda termino="costo_por_conversacion" /></>} />
        <Kpi label="Leads al CRM · 12 meses" value={n(t.leads12)}
          hint={<>{t.costoLead !== null ? `${usd(t.costoLead, 2)} de pauta por lead` : 'Todos los canales'} <Ayuda termino="costo_por_lead" /></>} />
        <Kpi label="Días sin publicar" value={t.diasSinPublicar ?? '—'}
          tone={t.diasSinPublicar !== null && t.diasSinPublicar > 21 ? 'text-amber-600' : ''}
          hint={<>{t.ultimaPieza ? `Última: ${fechaCorta(t.ultimaPieza)}` : 'Sin dato de Instagram'} <Ayuda termino="dias_sin_publicar" /></>} />
      </div>

      {/* ── Qué está funcionando: lo publicado por las fábricas, por estilo y etiqueta, y los «Ads» a las 72 h (2026-10-30) ── */}
      <QueFunciona />

      {/* ── Métricas de cada pieza: reels, carruseles, imágenes e historias guardadas cada 6 h (2026-11-11) ── */}
      <MetricasPiezas />

      {/* ── Director de marketing: cada lunes mide, decide por regla y deja todo deshacible (2026-11-11) ── */}
      <DirectorMarketing />

      {/* ── Qué piezas traen clientes: pieza → lead → venta (atribución, 2026-11-02) ── */}
      <QuePiezasTraenClientes />

      {/* ── Pauta contra leads ── */}
      <section className="bg-white rounded-xl border border-border p-5 mb-4">
        <Titulo termino="gasto_publicitario">Pauta y leads, mes por mes</Titulo>
        {datos.pauta.error ? (
          <Aviso>Meta no entregó los datos de la cuenta de anuncios: «{datos.pauta.error}». Los leads del CRM sí están abajo.</Aviso>
        ) : (
          <>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={serie} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis dataKey="etiqueta" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="g" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                  <YAxis yAxisId="l" orientation="right" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip formatter={(v, name) => (v === null || v === undefined ? ['sin dato', name] : name === 'Gasto' ? [usd(Number(v), 2), name] : [n(Number(v)), name])} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="g" dataKey="gasto" name="Gasto" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="l" dataKey="leads" name="Leads al CRM" stroke="var(--color-accent, #0f766e)" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
                  <Line yAxisId="l" dataKey="conversaciones" name="Conversaciones" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-text-muted mt-2">
              Gasto y conversaciones: cuenta de anuncios de Meta {cuentaAds}. Leads: los que entraron al CRM cada mes, por cualquier canal
              {datos.leads.primer_mes ? `; antes de ${nombreMes(datos.leads.primer_mes)} el CRM no registraba leads y ese tramo sale sin dato` : ''}.
              Aquí se cuentan todos los leads del mes; el costo exacto de cada anuncio está en «Leads por anuncio».
            </p>
          </>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* ── Canales ── */}
        <section className="bg-white rounded-xl border border-border p-5">
          <Titulo termino="avance_canal">Por dónde entran y cuáles avanzan</Titulo>
          <div className="overflow-x-auto">
            <ListaPro<any>
              id="resultados-canales" items={datos.leads.canales} clave={(c) => c.canal} buscar={(c) => c.etiqueta} nombrePlural="canales" placeholderBuscar="Buscar canal…"
              ordenInicial={{ columna: 'leads', desc: true }} claseFila={(c) => (c.leads < 10 ? 'text-text-muted' : '')}
              columnas={[
                { id: 'canal', titulo: 'Canal', render: (c) => c.etiqueta, orden: (c) => c.etiqueta },
                { id: 'leads', titulo: 'Leads', alinear: 'der', render: (c) => <span className="tabular-nums">{n(c.leads)}</span>, orden: (c) => c.leads },
                { id: 'avanzaron', titulo: 'Avanzaron', alinear: 'der', render: (c) => <span className="tabular-nums">{n(c.avanzados)} <span className="text-[11px] text-text-muted">({Math.round((c.avanzados / c.leads) * 100)} %)</span></span>, orden: (c) => c.avanzados / (c.leads || 1) },
                { id: 'cotizados', titulo: 'Cotizados', alinear: 'der', render: (c) => <span className="tabular-nums">{n(c.cotizados)}</span>, orden: (c) => c.cotizados },
                { id: 'ventas', titulo: <span className="inline-flex items-center gap-1">Ventas <Ayuda termino="ingreso_por_lead" lado="izquierda" /></span>, alinear: 'der', render: (c) => <span className="tabular-nums">{c.ganados ? `${c.ganados} · ${usd(c.ingreso)}` : '0'}</span>, orden: (c) => c.ingreso || 0 },
              ]}
            />
          </div>
          <p className="text-[11px] text-text-muted mt-2">
            Todos los leads del CRM por su origen. Los canales con menos de 10 leads salen en gris y no se usan para concluir.
          </p>
        </section>

        {/* ── Plan del mes ── */}
        <section className="bg-white rounded-xl border border-border p-5">
          <Titulo termino="plan_del_mes">Plan del mes contra lo publicado</Titulo>
          {datos.planes.length === 0 ? (
            <p className="text-sm text-text-muted">No hay plan para este mes ni para el siguiente.</p>
          ) : (
            <div className="space-y-4">
              {datos.planes.map((p) => {
                const pub = p.por_estado['publicado'] || 0
                return (
                  <div key={p.id} className="border border-border rounded-lg p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm capitalize">{nombreMes(p.mes.slice(0, 7))}</p>
                      <span className="text-[11px] rounded-full px-2 py-0.5 bg-gray-100">{ESTADO_PLAN[p.estado] || p.estado}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div className="h-full bg-accent" style={{ width: `${p.planeadas ? Math.min(100, (pub / p.planeadas) * 100) : 0}%` }} />
                      </div>
                      <span className="text-xs tabular-nums whitespace-nowrap">{pub} de {p.planeadas} publicadas</span>
                    </div>
                    <p className="text-[11px] text-text-muted mt-1.5">
                      {Object.entries(p.por_estado).filter(([k]) => k !== 'publicado').map(([k, v]) => `${v} ${(ESTADOS[k] || k).toLowerCase()}`).join(' · ') || 'Ninguna pieza en la cola de publicación'}
                      {p.atrasadas > 0 && <span className="text-amber-700"> · {p.atrasadas} atrasadas</span>}
                      {p.proxima && <> · próxima el {fechaCorta(p.proxima)}</>}
                    </p>
                    {p.objetivos.length > 0 && (
                      <details className="mt-2">
                        <summary className="text-[11px] text-text-muted cursor-pointer">Objetivos que propuso el Director de marketing</summary>
                        <ul className="mt-1 text-xs text-text-muted list-disc pl-4 space-y-0.5">
                          {p.objetivos.map((o, i) => <li key={i}>{o}</li>)}
                        </ul>
                        <p className="text-[10px] text-text-muted mt-1">Son metas propuestas al armar el plan, no mediciones.</p>
                      </details>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          <Link href="/marketing/estrategia" className="text-xs text-accent mt-3 inline-block">Abrir la estrategia →</Link>
        </section>
      </div>

      {/* ── Leads por anuncio (E10) ── */}
      <section className="bg-white rounded-xl border border-border p-5 mb-4">
        <Titulo termino="lead_por_anuncio">Leads por anuncio</Titulo>
        {datos.anuncios.filas.length === 0 ? (
          <p className="text-sm text-text-muted">Ningún lead tiene guardado el anuncio por el que llegó.</p>
        ) : (
          <div className="overflow-x-auto">
            <ListaPro<any>
              id="resultados-anuncios" items={datos.anuncios.filas} clave={(a) => String(a.anuncio_id)} buscar={(a) => `${a.nombre || ''} ${a.anuncio_id}`} nombrePlural="anuncios" placeholderBuscar="Buscar anuncio…"
              ordenInicial={{ columna: 'leads', desc: true }} claseFila={(a) => (a.leads < 10 ? 'text-text-muted' : '')}
              columnas={[
                { id: 'anuncio', titulo: 'Anuncio', render: (a) => a.nombre || <span className="text-text-muted">Anuncio {a.anuncio_id} (no está en la cuenta)</span>, orden: (a) => a.nombre || null },
                { id: 'gasto', titulo: <span className="inline-flex items-center gap-1">Gasto <Ayuda termino="gasto_publicitario" lado="izquierda" /></span>, alinear: 'der', render: (a) => <span className="tabular-nums">{a.gasto === null ? 'sin dato' : usd(a.gasto, 2)}</span>, orden: (a) => a.gasto },
                { id: 'leads', titulo: 'Leads', alinear: 'der', render: (a) => <span className="tabular-nums">{n(a.leads)}</span>, orden: (a) => a.leads },
                { id: 'porlead', titulo: <span className="inline-flex items-center gap-1">Por lead <Ayuda termino="costo_por_lead" lado="izquierda" /></span>, alinear: 'der', render: (a) => <span className="tabular-nums">{a.gasto ? usd(a.gasto / a.leads, 2) : 'sin dato'}</span>, orden: (a) => (a.gasto ? a.gasto / a.leads : null) },
                { id: 'avanzaron', titulo: <span className="inline-flex items-center gap-1">Avanzaron <Ayuda termino="avance_canal" lado="izquierda" /></span>, alinear: 'der', render: (a) => <span className="tabular-nums">{n(a.avanzados)} <span className="text-[11px] text-text-muted">({Math.round((a.avanzados / a.leads) * 100)} %)</span></span>, orden: (a) => a.avanzados / (a.leads || 1) },
                { id: 'cotizados', titulo: 'Cotizados', alinear: 'der', render: (a) => <span className="tabular-nums">{n(a.cotizados)}</span>, orden: (a) => a.cotizados },
                { id: 'ventas', titulo: 'Ventas', alinear: 'der', render: (a) => <span className="tabular-nums">{a.ganados ? `${a.ganados} · ${usd(a.ingreso)}` : '0'}</span>, orden: (a) => a.ingreso || 0 },
              ]}
            />
          </div>
        )}
        <p className="text-[11px] text-text-muted mt-2">
          {datos.anuncios.atribuidos} de {datos.anuncios.total} leads saben por qué anuncio llegaron; los demás entraron por otro
          canal o antes de que Meta avisara el anuncio. Gasto de toda la vida del anuncio, leído de Meta
          {datos.anuncios.error ? ` (hoy Meta no respondió: ${datos.anuncios.error})` : ''}. Los anuncios con menos de 10 leads salen en
          gris y no se usan para concluir.
        </p>
      </section>

      {/* ── Orgánico ── */}
      <section className="bg-white rounded-xl border border-border p-5 mb-4">
        <Titulo termino="alcance">Instagram: qué se publicó y a quién llegó</Titulo>
        {datos.organico.error ? (
          <Aviso>Instagram no entregó los datos: «{datos.organico.error}».</Aviso>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { l: 'Alcance · 28 días', v: datos.organico.cuenta28.alcance, k: 'alcance' },
                { l: 'Visitas al perfil · 28 días', v: datos.organico.cuenta28.visitas_perfil, k: 'visitas_perfil' },
                { l: 'Clics al sitio web · 28 días', v: datos.organico.cuenta28.clics_web, k: 'clics_web' },
              ].map((x) => (
                <div key={x.l} className="rounded-lg bg-gray-50 p-3">
                  <p className="text-[11px] text-text-muted flex items-center gap-1">{x.l} <Ayuda termino={x.k} /></p>
                  <p className="text-xl font-semibold tabular-nums mt-1">{n(x.v)}</p>
                </div>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-text-muted border-b border-border">
                    <th className="py-2 pr-2 font-medium">Fecha</th>
                    <th className="py-2 px-2 font-medium">Formato</th>
                    <th className="py-2 px-2 font-medium text-right">Alcance</th>
                    <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Guardados y compartidos <Ayuda termino="guardados_compartidos" lado="izquierda" /></th>
                    <th className="py-2 px-2 font-medium text-right">Me gusta</th>
                    <th className="py-2 px-2 font-medium text-right">Comentarios</th>
                    <th className="py-2 pl-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {datos.organico.piezas.slice(0, 15).map((p) => (
                    <tr key={p.enlace} className="border-b border-border last:border-0">
                      <td className="py-2 pr-2 whitespace-nowrap">{fechaCorta(p.fecha)}</td>
                      <td className="py-2 px-2">{p.formato}</td>
                      <td className="py-2 px-2 text-right tabular-nums">{n(p.alcance)}</td>
                      <td className="py-2 px-2 text-right tabular-nums">
                        {p.guardados === null && p.compartidos === null ? '—' : n((p.guardados || 0) + (p.compartidos || 0))}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums">{n(p.me_gusta)}</td>
                      <td className="py-2 px-2 text-right tabular-nums">{n(p.comentarios)}</td>
                      <td className="py-2 pl-2">
                        <a href={p.enlace} target="_blank" rel="noopener noreferrer" className="text-accent inline-flex" aria-label="Ver en Instagram"><ExternalLink size={14} /></a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-text-muted mt-2">Las últimas publicaciones de la cuenta de Instagram de 321, leídas de Meta al abrir esta pantalla.</p>
          </>
        )}
      </section>

      {/* ── Audiencia ── */}
      <section className="bg-white rounded-xl border border-border p-5 mb-4">
        <Titulo termino="audiencia">Audiencia: quién te sigue y a quién le llega la pauta</Titulo>
        {datos.audiencia?.error ? (
          <Aviso>Meta no entregó los datos de audiencia: «{datos.audiencia.error}».</Aviso>
        ) : datos.audiencia ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-text-muted mb-2">
                Seguidores: Instagram <b className="text-text tabular-nums">{n(datos.audiencia.seguidores_ig)}</b> · Facebook <b className="text-text tabular-nums">{n(datos.audiencia.seguidores_fb)}</b>
              </p>
              {[{ t: 'Ciudad', xs: datos.audiencia.ciudades.slice(0, 8) }, { t: 'Edad', xs: datos.audiencia.edades }, { t: 'Género', xs: datos.audiencia.generos }].map((g) => {
                const max = Math.max(...g.xs.map((x) => x.valor), 1)
                const total = g.xs.reduce((a, x) => a + x.valor, 0) || 1
                return (
                  <div key={g.t} className="mb-3">
                    <p className="text-[11px] font-medium text-text-muted mb-1">{g.t}</p>
                    {g.xs.map((x) => (
                      <div key={x.etiqueta} className="flex items-center gap-2 text-xs mb-0.5">
                        <span className="w-40 truncate" title={x.etiqueta}>{x.etiqueta.replace(/ Province$/i, '')}</span>
                        <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full bg-accent" style={{ width: `${(x.valor / max) * 100}%` }} /></div>
                        <span className="w-20 text-right tabular-nums">{n(x.valor)} <span className="text-text-muted">({Math.round((x.valor / total) * 100)} %)</span></span>
                      </div>
                    ))}
                  </div>
                )
              })}
              <p className="text-[11px] text-text-muted">Seguidores de Instagram de 321, leídos de Meta. Las ciudades son las principales que reporta Meta, no el total.</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-text-muted mb-1">Gasto en publicidad por región · 12 meses</p>
              {datos.audiencia.pauta_region.slice(0, 8).map((x) => {
                const max = Math.max(...datos.audiencia.pauta_region.map((y) => y.gasto), 1)
                return (
                  <div key={x.etiqueta} className="flex items-center gap-2 text-xs mb-0.5">
                    <span className="w-40 truncate" title={x.etiqueta}>{x.etiqueta.replace(/ Province$/i, '')}</span>
                    <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full bg-slate-400" style={{ width: `${(x.gasto / max) * 100}%` }} /></div>
                    <span className="w-16 text-right tabular-nums">{usd(x.gasto, 2)}</span>
                  </div>
                )
              })}
              <p className="text-[11px] font-medium text-text-muted mt-4 mb-1 flex items-center gap-1">Quién escribe y cuánto cuesta · 12 meses <Ayuda termino="costo_por_conversacion" /></p>
              <table className="w-full text-xs">
                <thead><tr className="text-left text-text-muted border-b border-border"><th className="py-1 font-medium">Grupo</th><th className="py-1 font-medium text-right">Gasto</th><th className="py-1 font-medium text-right">Conversaciones</th><th className="py-1 font-medium text-right">Costo c/u</th></tr></thead>
                <tbody>
                  {datos.audiencia.pauta_edad_genero.slice(0, 10).map((x) => (
                    <tr key={x.etiqueta} className={`border-b border-border last:border-0 ${(x.conversaciones || 0) < 20 ? 'text-text-muted' : ''}`}>
                      <td className="py-1">{x.etiqueta}</td>
                      <td className="py-1 text-right tabular-nums">{usd(x.gasto, 2)}</td>
                      <td className="py-1 text-right tabular-nums">{n(x.conversaciones)}</td>
                      <td className="py-1 text-right tabular-nums">{x.conversaciones ? usd(x.gasto / x.conversaciones, 2) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-text-muted mt-1">Cuenta de anuncios de Meta. En gris, grupos con menos de 20 conversaciones: no alcanzan para concluir. Meta no reporta conversaciones por región.</p>
            </div>
          </div>
        ) : null}
      </section>

      {/* ── Competencia ── */}
      {datos.competencia.length > 0 && (
        <section className="bg-white rounded-xl border border-border p-5 mb-4">
          <Titulo termino="tasa_interaccion">Tu cuenta contra la competencia</Titulo>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-text-muted border-b border-border">
                  <th className="py-2 pr-2 font-medium">Cuenta</th>
                  <th className="py-2 px-2 font-medium">Tipo</th>
                  <th className="py-2 px-2 font-medium text-right">Seguidores</th>
                  <th className="py-2 pl-2 font-medium text-right">Tasa de interacción</th>
                </tr>
              </thead>
              <tbody>
                {datos.competencia.map((c) => (
                  <tr key={c.cuenta} className={`border-b border-border last:border-0 ${c.propia ? 'bg-accent/5 font-medium' : ''}`}>
                    <td className="py-2 pr-2">
                      <a href={`https://www.instagram.com/${c.cuenta}/`} target="_blank" rel="noopener noreferrer" className="hover:text-accent">@{c.cuenta}</a>
                      {c.propia && <span className="ml-1.5 text-[10px] rounded-full px-1.5 py-0.5 bg-accent text-white">321</span>}
                    </td>
                    <td className="py-2 px-2 text-xs text-text-muted capitalize">{c.categoria.replace('_', ' ')}</td>
                    <td className="py-2 px-2 text-right tabular-nums">{n(c.seguidores)}</td>
                    <td className="py-2 pl-2 text-right tabular-nums">{pct(c.tasa_interaccion)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-text-muted mt-2">
            Medición del Director de marketing sobre Instagram, la más reciente de cada cuenta ({fechaCorta(datos.competencia[0].fecha)}).
          </p>
        </section>
      )}

      <p className="text-[11px] text-text-muted">Actualizado {fechaCorta(datos.generado)}.</p>
    </div>
  )
}
