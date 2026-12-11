'use client'

// Seguimiento automático dentro de «Hoy» (compacto: lo de ahora y el informe de la mañana) y del Panel de Control (con la serie de días y el detalle por plantilla).
// Todo sale de /api/seguimiento/resumen: lo de hoy en vivo y lo medido a las 8:00. Regla C: son cuentas sobre datos reales.
import { useVivo } from '@/lib/useVivo'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalendarClock, MessageCircle, Send, Sparkles, UserX } from 'lucide-react'
import ListaPro from '@/components/ListaPro'
import { acaFetch } from '@/lib/academy/cliente'

interface Resumen {
  sin_tabla: boolean
  vivo: { enviados_hoy: number; respondieron_hoy: number; botones_hoy: number; por_enviar_24h: number; en_cadencia: number; bajas_hoy: number; reglas_activas: number; citas: { id: string; fecha_hora: string; nombre: string; telefono: string }[]; prioritarios: { id: string; nombre: string; telefono: string; stage: string }[] }
  ultimo: { fecha: string; informe: string; metricas: Record<string, any>; hallazgos: string[]; propuestas_pendientes: number; propuestas: { tipo: string; propuesta: string; estado: string }[] } | null
  serie: { fecha: string; enviados: number; entregados: number; leidos: number; respondieron: number; fallidos: number }[]
  por_plantilla: Record<string, { enviados: number; entregados: number; leidos: number; respondieron: number; botones: Record<string, number> }>
}
export function useResumenSeguimiento() {
  const [d, setD] = useState<Resumen | null>(null)
  const cargar = () => acaFetch<Resumen>('/api/seguimiento/resumen').then(setD)
  useEffect(() => { cargar().catch(() => undefined) }, [])   // eslint-disable-line react-hooks/exhaustive-deps
  useVivo(cargar, 120000)
  return d
}
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—')
const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' })

function Tarjeta({ icono, etiqueta, valor, nota }: { icono: React.ReactNode; etiqueta: string; valor: React.ReactNode; nota?: string }) {
  return <div className="rounded-xl border border-border bg-white p-3"><p className="flex items-center gap-1.5 text-[11px] text-text-muted">{icono}{etiqueta}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>{nota && <p className="text-[11px] text-text-muted">{nota}</p>}</div>
}

/** Para «Hoy»: lo que importa del seguimiento para decidir hoy. */
export function SeguimientoHoy() {
  const d = useResumenSeguimiento()
  if (!d) return null
  const v = d.vivo, u = d.ultimo
  return (
    <div className="mb-6 rounded-xl border border-border bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="eyebrow">Seguimiento automático · hoy</p><Link href="/follow-ups" className="text-xs text-accent underline">Abrir Seguimientos</Link></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta icono={<Send size={12} />} etiqueta="Enviados hoy" valor={v.enviados_hoy} nota={`${v.por_enviar_24h} por enviar en 24 h`} />
        <Tarjeta icono={<MessageCircle size={12} />} etiqueta="Respondieron hoy" valor={v.respondieron_hoy} nota={`${v.botones_hoy} tocaron un botón · ${pct(v.respondieron_hoy, v.enviados_hoy)}`} />
        <Tarjeta icono={<Sparkles size={12} />} etiqueta="En seguimiento" valor={v.en_cadencia} nota={`${v.reglas_activas} reglas del agente activas`} />
        <Tarjeta icono={<UserX size={12} />} etiqueta="Bajas hoy" valor={v.bajas_hoy} nota="pidieron no ser contactados" />
      </div>
      {u && (
        <div className="mt-4 rounded-lg bg-surface/60 p-3 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Lo que midió el sistema a las 8:00 ({new Date(u.fecha + 'T12:00:00').toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })})</p>
          <p className="mt-1 whitespace-pre-wrap">{u.informe}</p>
          {u.propuestas_pendientes > 0 && <Link href="/follow-ups" className="mt-2 inline-block text-xs font-medium text-accent underline">{u.propuestas_pendientes} propuesta(s) esperan tu aprobación</Link>}
        </div>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {!!v.prioritarios.length && <div><p className="mb-1 flex items-center gap-1 text-xs font-semibold"><MessageCircle size={12} /> Para atender tú primero (cita o cotización previas)</p>
          <ul className="grid gap-1 text-xs">{v.prioritarios.map((p) => <li key={p.id} className="flex justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5"><Link href={`/leads/${p.id}`} className="font-medium underline-offset-2 hover:underline">{p.nombre}</Link><span className="tabular-nums text-text-muted">{p.telefono}</span></li>)}</ul></div>}
        {!!v.citas.length && <div><p className="mb-1 flex items-center gap-1 text-xs font-semibold"><CalendarClock size={12} /> Citas de las próximas 24 h</p>
          <ul className="grid gap-1 text-xs">{v.citas.map((c) => <li key={c.id} className="flex justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5"><span className="font-medium">{c.nombre}</span><span className="tabular-nums text-text-muted">{new Date(c.fecha_hora).toLocaleDateString('es-EC', { weekday: 'short', day: 'numeric', timeZone: 'America/Guayaquil' })} {hora(c.fecha_hora)}</span></li>)}</ul></div>}
      </div>
    </div>
  )
}

/** Para el Panel de Control: la serie de días y el detalle por plantilla. */
export function SeguimientoPanel() {
  const d = useResumenSeguimiento()
  if (!d) return <p className="text-sm text-text-muted">Cargando…</p>
  const u = d.ultimo, m = u?.metricas
  const filas = Object.entries(d.por_plantilla).map(([k, x]) => ({ plantilla: k, ...x, botones_n: Object.values(x.botones || {}).reduce((a, b) => a + b, 0) }))
  return (
    <div className="grid gap-4">
      {d.sin_tabla && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Falta activar las tablas del aprendizaje diario (migración 059).</p>}
      <SeguimientoHoy />
      {m && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Tarjeta etiqueta="Enviados (24 h)" valor={m.enviados} icono={null} />
          <Tarjeta etiqueta="Entregados" valor={pct(m.entregados, m.enviados)} icono={null} nota={`${m.entregados} de ${m.enviados}`} />
          <Tarjeta etiqueta="Leídos" valor={pct(m.leidos, m.entregados || m.enviados)} icono={null} nota={`${m.leidos} leídos`} />
          <Tarjeta etiqueta="Respondieron" valor={pct(m.respondieron, m.enviados)} icono={null} nota={`${m.respondieron}${m.horas_mediana_respuesta != null ? ` · mediana ${m.horas_mediana_respuesta} h` : ''}`} />
          <Tarjeta etiqueta="Fallidos" valor={m.fallidos} icono={null} nota={(m.errores || [])[0] || 'sin errores'} />
        </div>
      )}
      {d.serie.length > 1 && (
        <div className="rounded-xl border border-border bg-white p-5">
          <p className="eyebrow mb-3">Últimos {d.serie.length} días (medido cada mañana)</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.serie} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="fecha" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} tickFormatter={(f) => String(f).slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--color-border)', fontSize: 12 }} />
                <Area type="monotone" dataKey="enviados" name="Enviados" stroke="#ff6a1a" fill="#ff6a1a" fillOpacity={0.08} strokeWidth={2} />
                <Area type="monotone" dataKey="entregados" name="Entregados" stroke="#14b8a6" fill="none" strokeWidth={1.5} />
                <Area type="monotone" dataKey="respondieron" name="Respondieron" stroke="#e8501c" fill="none" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {!!filas.length && (
        <div>
          <p className="mb-2 text-sm font-semibold">Por plantilla (últimas 24 h)</p>
          <ListaPro<(typeof filas)[number]> id="seguimiento-por-plantilla" items={filas} clave={(f) => f.plantilla} nombrePlural="plantillas" buscar={(f) => f.plantilla} placeholderBuscar="Buscar plantilla…" ordenInicial={{ columna: 'enviados', desc: true }}
            columnas={[
              { id: 'plantilla', titulo: 'Plantilla', render: (f) => f.plantilla, orden: (f) => f.plantilla },
              { id: 'enviados', titulo: 'Enviados', alinear: 'der', render: (f) => <span className="tabular-nums">{f.enviados}</span>, orden: (f) => f.enviados },
              { id: 'entregados', titulo: 'Entregados', alinear: 'der', render: (f) => <span className="tabular-nums">{f.entregados}</span>, orden: (f) => f.entregados },
              { id: 'leidos', titulo: 'Leídos', alinear: 'der', render: (f) => <span className="tabular-nums">{f.leidos}</span>, orden: (f) => f.leidos },
              { id: 'resp', titulo: 'Respondieron', alinear: 'der', render: (f) => <span className="tabular-nums">{f.respondieron} <span className="text-[11px] text-text-muted">({pct(f.respondieron, f.enviados)})</span></span>, orden: (f) => f.respondieron / (f.enviados || 1) },
              { id: 'botones', titulo: 'Botones', alinear: 'der', render: (f) => <span className="text-xs text-text-muted" title={Object.entries(f.botones || {}).map(([b, n]) => `${b}: ${n}`).join(' · ')}>{f.botones_n || '—'}</span>, orden: (f) => f.botones_n },
            ]} />
        </div>
      )}
      {u?.propuestas?.length ? (
        <div className="rounded-xl border border-border bg-white p-5"><p className="eyebrow mb-2">Propuestas del último informe</p>
          <ul className="grid gap-1.5 text-sm">{u.propuestas.map((p, i) => <li key={i} className="flex items-start justify-between gap-3"><span><b className="text-xs uppercase tracking-wider text-text-muted">{p.tipo.replace('_', ' ')}</b> · {p.propuesta}</span><span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${p.estado === 'aplicada' ? 'bg-emerald-100 text-emerald-800' : p.estado === 'rechazada' || p.estado === 'archivada' ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-800'}`}>{p.estado}</span></li>)}</ul>
          <Link href="/follow-ups" className="mt-2 inline-block text-xs text-accent underline">Aprobar o rechazar en Seguimientos → Aprendizaje</Link></div>
      ) : null}
    </div>
  )
}
