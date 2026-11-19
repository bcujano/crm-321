'use client'

// Panel de Control: todo el sistema en una pantalla. Ventas, marketing, obras, voz, IA, automatizaciones y salud.
import { useVivo } from '@/lib/useVivo'
import { useCallback, useEffect, useState } from 'react'
import { SeguimientoPanel } from '@/components/seguimientos/ResumenSeguimiento'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, AlertTriangle, Bot, DollarSign, Loader2, Power, RefreshCw, ShieldCheck, Workflow } from 'lucide-react'
import { cambiarAutomatizacion, fetchPanel } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { PageHeader } from '@/components/ui'
import { Lecturas } from '@/components/Lecturas'
import { lecturaPanel } from '@/lib/lecturas-mercado'
import Atajos from '@/components/Atajos'
import TableroEjecucion from '@/components/panel/TableroEjecucion'

const TABS = ['Resumen', 'Ejecución', 'Ventas', 'Seguimiento', 'Operación', 'Inteligencia IA', 'Automatizaciones', 'Salud y registro'] as const
type Tab = (typeof TABS)[number]

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const usd2 = (n: number) => '$' + Number(n || 0).toFixed(2)
const hora = (f: string) => new Date(f).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const COLOR = 'var(--color-accent)'
const PALETA = ['#0891b2', '#f59e0b', '#22c55e', '#6366f1', '#ef4444', '#94a3b8', '#a21d2b']

function Celda({ label, valor, detalle, tono = '' }: { label: string; valor: React.ReactNode; detalle?: React.ReactNode; tono?: string }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="eyebrow">{label}</p>
      <p className={`text-[1.5rem] leading-tight font-semibold tabular-nums mt-1 ${tono}`}>{valor}</p>
      {detalle && <p className="text-xs text-text-muted mt-1">{detalle}</p>}
    </div>
  )
}

function Reparto({ titulo, datos, moneda = false }: { titulo: string; datos: Record<string, number>; moneda?: boolean }) {
  const filas = Object.entries(datos || {}).sort((a, b) => b[1] - a[1]).slice(0, 8)
  const total = filas.reduce((t, [, v]) => t + v, 0) || 1
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <p className="eyebrow mb-3">{titulo}</p>
      {filas.length === 0 && <p className="text-sm text-text-muted">Sin datos.</p>}
      {filas.map(([k, v]) => (
        <div key={k} className="flex items-center gap-3 py-1">
          <span className="text-sm w-36 truncate capitalize">{String(k).replace(/_/g, ' ')}</span>
          <div className="flex-1 bg-surface rounded-full h-2 overflow-hidden"><div className="bg-accent h-full" style={{ width: `${(v / total) * 100}%` }} /></div>
          <span className="text-sm tabular-nums w-20 text-right">{moneda ? usd(v) : v}</span>
        </div>
      ))}
    </div>
  )
}

export default function PanelPage() {
  const { agent } = useAuth()
  const [d, setD] = useState<any>(null)
  const [tab, setTab] = useState<Tab>('Resumen')
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    try { setD(await fetchPanel()) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar])
  useVivo(() => fetchPanel().then(setD), 120000)

  async function alternar(clave: string, activa: boolean) {
    setD((p: any) => ({ ...p, automatizaciones: p.automatizaciones.map((a: any) => (a.clave === clave ? { ...a, activa } : a)) }))
    try { await cambiarAutomatizacion(clave, activa); toast.success(activa ? 'Encendida' : 'Apagada') }
    catch (e: any) { toast.error(e.message); cargar() }
  }

  if (agent && agent.role !== 'superadmin') return <div className="bg-white rounded-xl border border-border p-10 text-center text-sm text-text-muted">Solo el superadmin ve el Panel de Control.</div>
  if (cargando || !d) return <div className="flex items-center gap-2 text-sm text-text-muted p-10"><Loader2 size={16} className="animate-spin" /> Leyendo todo el sistema…</div>

  const v = d.ventas, m = d.modulos, c = d.costos
  const caidos = d.salud.filter((x: any) => !x.ok).length
  const maxDia = Math.max(...c.por_dia.map((x: any) => x.costo), 0.001)

  return (
    <div>
      <PageHeader eyebrow="Panel de Control" title="Todo el sistema en una pantalla"
        subtitle="Ventas, marketing, obras, voz, inteligencia artificial y salud de los servicios."
        actions={<button onClick={cargar} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:border-accent"><RefreshCw size={14} /> Actualizar</button>} />

      <Atajos items={[{ href: '/reportes', label: 'Reportes' }, { href: '/registro-reuniones', label: 'Registro de reuniones' }]} />

      {/* R1: el panel muestra el estado; esto dice qué exige una decisión hoy. */}
      <Lecturas items={lecturaPanel(d)} titulo="¿Qué necesita una decisión mía hoy?" />

      {d.incidencias?.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-4 mb-5">
          <p className="eyebrow mb-1 flex items-center gap-1.5"><AlertTriangle size={13} /> Lo que necesita tu atención</p>
          <p className="text-xs text-text-muted mb-3">
            <b className="text-text">Falla</b> = algo se rompió y hay que arreglarlo. <b className="text-text">Decisión</b> = el
            sistema funcionó bien y ahora te toca a ti. Cada una trae qué hacer.
          </p>
          <div className="grid md:grid-cols-2 gap-3">
            {d.incidencias.map((i: any, k: number) => (
              <div key={k} className="rounded-lg border border-border p-3">
                <div className="flex items-start gap-2">
                  <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${i.nivel === 'alta' ? 'bg-red-500' : 'bg-amber-500'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{i.texto}</span>
                      {i.clase && (
                        <span className={`text-[10px] font-semibold rounded px-1.5 py-0.5 ${
                          i.clase === 'falla' ? 'bg-red-50 text-red-700' : 'bg-surface-alt text-text-muted'}`}>
                          {i.clase === 'falla' ? 'Falla' : 'Decisión'}
                        </span>
                      )}
                    </div>
                    {i.solucion && <p className="text-xs text-text-muted mt-1">{i.solucion}</p>}
                    {i.enlace && <a href={i.enlace} className="text-xs text-accent hover:underline mt-1.5 inline-block">Ir a resolverlo →</a>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-border p-4 mb-5">
        <p className="eyebrow mb-2">Cómo leer los avisos de más abajo</p>
        <p className="text-xs text-text-muted">
          Los avisos de <b className="text-text">«mensaje frenado»</b> <b className="text-text">no son fallas del
          sistema: son el sistema funcionando</b>. El supervisor de IA revisa cada mensaje antes de que salga al
          cliente y frena el que promete precios fuera de la ficha, descuentos, plazos o el que va a un lead ya
          cerrado. Cada uno queda anotado en la ficha del lead con el motivo. Si ves muchos del mismo tipo,
          eso sí vale revisarlo: significa que una secuencia está mal escrita.
          Lo que de verdad está roto sale arriba, marcado como <b className="text-text">Falla</b>.
        </p>
      </div>

      <div className="flex gap-6 border-b border-border mb-5 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${tab === t ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>{t}</button>
        ))}
      </div>

      {tab === 'Resumen' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            <Celda label="Leads abiertos" valor={v.abiertos} detalle={`${v.nuevos_7} nuevos esta semana`} />
            <Celda label="Pipeline" valor={usd(v.pipeline_usd)} detalle={`Conversión ${v.conversion_pct}%`} />
            <Celda label="Calientes sin contacto" valor={v.calientes_sin_contacto} tono={v.calientes_sin_contacto ? 'text-red-600' : ''} detalle="Más de 48 h" />
            <Celda label="Obras activas" valor={m.obras.activas} detalle={`Avance ${m.obras.avance_promedio}% · ${usd(m.obras.presupuesto_activo)}`} />
            <Celda label="Gasto de IA" valor={usd2(c.gasto_mes)} detalle={`${c.porcentaje}% del tope · proyección ${usd2(c.proyeccion_mes)}`} tono={c.porcentaje >= 80 ? 'text-amber-600' : ''} />
            <Celda label="Servicios" valor={`${d.salud.length - caidos}/${d.salud.length}`} tono={caidos ? 'text-red-600' : 'text-emerald-600'} detalle={caidos ? 'Hay caídos' : 'Todo responde'} />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            <Celda label="Contenido publicado" valor={m.marketing.publicadas} detalle={`${m.marketing.por_generar} por generar · ${m.marketing.con_error} con error`} />
            <Celda label="Campañas activas" valor={m.marketing.campanas_activas} detalle={`${usd(m.marketing.presupuesto_diario)}/día`} />
            <Celda label="Llamadas IA (60 d)" valor={m.voz.llamadas_60} detalle={`${m.voz.conectadas} conectadas · ${m.voz.minutos} min`} />
            <Celda label="Seguimientos" valor={m.seguimientos.pendientes} detalle={`${m.seguimientos.enviados} enviados · ${m.seguimientos.fallidos} fallidos`} />
            <Celda label="Prospectos" valor={m.prospeccion.total} detalle={`${m.prospeccion.nuevos} sin contactar`} />
            <Celda label="Movimientos de la IA (24 h)" valor={d.actividad.ultimas_24h} detalle="Leads movidos solos" />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Gasto de IA por día (60 días)</p>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={c.por_dia}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="fecha" tick={{ fontSize: 10 }} tickFormatter={(f) => String(f).slice(5)} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(x: any) => [usd2(x), 'Costo']} />
                  <Area type="monotone" dataKey="costo" stroke={COLOR} fill={COLOR} fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
              <p className="text-xs text-text-muted mt-2">{c.llamadas_ia_mes} llamadas a la IA este mes · {(c.tokens_mes / 1000).toFixed(0)}k tokens · máximo diario {usd2(maxDia)}</p>
            </div>
            <Reparto titulo="Gasto por módulo (mes)" datos={Object.fromEntries((c.por_modulo || []).map((x: any) => [x.modulo, x.costo]))} moneda />
          </div>
        </div>
      )}

      {tab === 'Ejecución' && <TableroEjecucion />}

      {tab === 'Ventas' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            <Celda label="Leads totales" valor={v.total} detalle={`${v.nuevos_30} en 30 días`} />
            <Celda label="Abiertos" valor={v.abiertos} />
            <Celda label="Ganados" valor={v.ganados} detalle={usd(v.ingresos)} tono="text-emerald-600" />
            <Celda label="Conversión" valor={`${v.conversion_pct}%`} />
            <Celda label="Escribieron (7 d)" valor={v.inbound_7} />
            <Celda label="Sin agente" valor={v.sin_agente} tono={v.sin_agente ? 'text-amber-600' : ''} />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Leads por etapa</p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={Object.entries(v.por_etapa).map(([etapa, n]) => ({ etapa, n }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="etapa" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 11 }} /><Tooltip />
                  <Bar dataKey="n" radius={[4, 4, 0, 0]}>{Object.keys(v.por_etapa).map((_, i) => <Cell key={i} fill={PALETA[i % PALETA.length]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Temperatura de la cartera</p>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={Object.entries(v.por_temperatura).map(([name, value]) => ({ name, value }))} dataKey="value" nameKey="name" outerRadius={80} label>
                    {Object.keys(v.por_temperatura).map((_, i) => <Cell key={i} fill={PALETA[i % PALETA.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <Reparto titulo="De dónde llegan" datos={v.por_origen} />
            <Reparto titulo="Qué piden" datos={v.por_servicio} />
          </div>
        </div>
      )}

      {tab === 'Seguimiento' && <SeguimientoPanel />}

      {tab === 'Operación' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            <Celda label="Propiedades" valor={m.inmuebles.propiedades} detalle={`${m.inmuebles.disponibles} disponibles · ${usd(m.inmuebles.valor_cartera)}`} />
            <Celda label="Catálogo 321" valor={m.inmuebles.catalogo} />
            <Celda label="Obras" valor={m.obras.total} detalle={`${m.obras.vencidas} pasadas de fecha`} tono={m.obras.vencidas ? 'text-red-600' : ''} />
            <Celda label="Reservas Airbnb (60 d)" valor={m.airbnb.reservas_60} detalle={usd(m.airbnb.ingresos_60)} />
            <Celda label="Avalúos" valor={m.mercado.avaluos} detalle={`${m.mercado.estudios} estudios de mercado`} />
            <Celda label="Documentos generados" valor={m.mercado.documentos} detalle={`${m.mercado.noticias} noticias guardadas`} />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <Reparto titulo="Actividad del CRM (30 días)" datos={d.actividad30} />
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Marketing y contenido</p>
              {[['Piezas en 60 días', m.marketing.piezas_60], ['Publicadas', m.marketing.publicadas], ['Por generar', m.marketing.por_generar], ['Con error', m.marketing.con_error], ['Campañas', m.marketing.campanas], ['Campañas activas', m.marketing.campanas_activas]].map(([l, n]: any) => (
                <div key={l} className="flex justify-between text-sm py-1"><span className="text-text-muted">{l}</span><span className="tabular-nums">{n}</span></div>
              ))}
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Voz y reuniones</p>
              {[['Llamadas IA (60 d)', m.voz.llamadas_60], ['Conectadas', m.voz.conectadas], ['Minutos hablados', m.voz.minutos], ['Reuniones con dirección', m.voz.reuniones]].map(([l, n]: any) => (
                <div key={l} className="flex justify-between text-sm py-1"><span className="text-text-muted">{l}</span><span className="tabular-nums">{n}</span></div>
              ))}
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Tamaño de la base</p>
              {Object.entries(d.base_datos).map(([k, n]: any) => (
                <div key={k} className="flex justify-between text-sm py-1"><span className="text-text-muted capitalize">{k.replace(/_/g, ' ')}</span><span className="tabular-nums">{n}</span></div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Inteligencia IA' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Celda label="Gasto del mes" valor={usd2(c.gasto_mes)} detalle={`Tope ${usd(c.tope)} · ${c.porcentaje}%`} tono={c.porcentaje >= 80 ? 'text-amber-600' : ''} />
            <Celda label="Proyección del mes" valor={usd2(c.proyeccion_mes)} detalle="Al ritmo actual" />
            <Celda label="Llamadas a la IA" valor={c.llamadas_ia_mes} detalle={`${(c.tokens_mes / 1000).toFixed(0)}k tokens`} />
            <Celda label="Conversaciones con agentes" valor={m.agentes_ia.conversaciones} />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <Reparto titulo="Gasto por módulo" datos={Object.fromEntries((c.por_modulo || []).map((x: any) => [x.modulo, x.costo]))} moneda />
            <Reparto titulo="Gasto por modelo" datos={Object.fromEntries((c.por_modelo || []).map((x: any) => [x.modelo, x.costo]))} moneda />
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3 flex items-center gap-1.5"><Bot size={13} /> Pipeline movido por la IA</p>
              {d.actividad.pipeline.length === 0 && <p className="text-sm text-text-muted">Sin movimientos.</p>}
              {d.actividad.pipeline.map((p: any, i: number) => (
                <div key={i} className="py-1.5 border-b border-border last:border-0">
                  <p className="text-sm">{p.description.replace('🤖 Pipeline automático: ', '')}</p>
                  <p className="text-xs text-text-muted">{hora(p.created_at)}</p>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3 flex items-center gap-1.5"><ShieldCheck size={13} /> Supervisor de mensajes</p>
              {d.actividad.supervisor.length === 0 && <p className="text-sm text-text-muted">Sin intervenciones: todo lo enviado cumplía las reglas.</p>}
              {d.actividad.supervisor.map((p: any, i: number) => (
                <div key={i} className="py-1.5 border-b border-border last:border-0">
                  <p className="text-sm">{p.description.replace('🛡️ Supervisor: ', '')}</p>
                  <p className="text-xs text-text-muted">{hora(p.created_at)}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {d.agentes.map((a: any) => (
              <div key={a.id} className="bg-white rounded-xl border border-border p-4">
                <p className="text-sm font-medium">{a.cargo}</p>
                <p className="text-xs text-text-muted mt-1">{a.foco}</p>
                <p className="text-xs text-accent mt-1.5">{m.agentes_ia.por_departamento?.[a.id] || 0} conversación(es)</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'Automatizaciones' && (
        <div className="bg-white rounded-xl border border-border divide-y divide-border">
          {d.falta_sql && <p className="p-5 text-sm text-amber-700">Falta aplicar la migración 037.</p>}
          {d.automatizaciones.map((a: any) => (
            <div key={a.clave} className="flex items-start justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-sm font-medium flex items-center gap-2"><Workflow size={14} className="text-text-muted" />{a.nombre}</p>
                <p className="text-sm text-text-muted mt-0.5">{a.descripcion}</p>
                <p className="text-xs text-text-muted mt-1.5">
                  {a.ultima_ejecucion ? `Última vez: ${hora(a.ultima_ejecucion)}${a.ultimo_resultado ? ` · ${a.ultimo_resultado}` : ''}` : 'Todavía sin ejecuciones registradas'}
                  {a.config && Object.keys(a.config).length > 0 && ` · límites: ${JSON.stringify(a.config)}`}
                </p>
              </div>
              <button onClick={() => alternar(a.clave, !a.activa)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${a.activa ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                <Power size={13} />{a.activa ? 'Encendida' : 'Apagada'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'Salud y registro' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border divide-y divide-border">
            {d.salud.map((sv: any) => (
              <div key={sv.nombre} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${sv.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="text-sm font-medium flex items-center gap-1.5"><Activity size={13} className="text-text-muted" />{sv.nombre}</span>
                </div>
                <span className="text-xs text-text-muted tabular-nums">{sv.ok ? `OK · ${sv.ms} ms` : `Sin respuesta${sv.error ? ` · ${sv.error}` : ''}`}</span>
              </div>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Últimos avisos</p>
              {d.notificaciones.map((n: any) => (
                <div key={n.id} className="flex items-start justify-between gap-3 py-2 border-b border-border last:border-0">
                  <div className="min-w-0"><p className="text-sm truncate">{n.titulo}</p><p className="text-xs text-text-muted">{hora(n.created_at)} · {n.canal} · {n.entrega}</p></div>
                  <span className={`text-xs rounded-full border px-2 py-0.5 shrink-0 ${n.nivel === 'critica' ? 'bg-red-50 text-red-700 border-red-200' : n.nivel === 'importante' ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{n.nivel}</span>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Reuniones con dirección</p>
              {d.reuniones.map((r: any) => (
                <div key={r.id} className="py-2 border-b border-border last:border-0">
                  <div className="flex justify-between gap-3"><p className="text-sm truncate">{r.asunto}</p><span className="text-xs text-text-muted shrink-0">{r.estado}</span></div>
                  <p className="text-xs text-text-muted">{hora(r.created_at)}{r.duracion_seg ? ` · ${r.duracion_seg}s` : ''}{r.decisiones?.length ? ` · ${r.decisiones.length} decisión(es)` : ''}</p>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl border border-border p-5 lg:col-span-2">
              <p className="eyebrow mb-3">Auditoría: quién cambió qué</p>
              {d.auditoria.length === 0 && <p className="text-sm text-text-muted">Sin cambios registrados.</p>}
              {d.auditoria.map((a: any, i: number) => (
                <div key={i} className="flex justify-between gap-3 py-1.5 border-b border-border last:border-0 text-sm">
                  <span>{a.accion}</span>
                  <span className="text-xs text-text-muted shrink-0">{a.actor} · {hora(a.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
