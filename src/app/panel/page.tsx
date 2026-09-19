'use client'

// Panel de Control (solo superadmin): qué está vivo, cuánto cuesta, qué hizo la IA y qué se puede apagar.
import { useCallback, useEffect, useState } from 'react'
import { Activity, Bot, DollarSign, Loader2, Power, ShieldCheck, Workflow } from 'lucide-react'
import { fetchPanel, cambiarAutomatizacion } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'

const TABS = [
  { id: 'salud', label: 'Salud' },
  { id: 'costos', label: 'Costos' },
  { id: 'automatizaciones', label: 'Automatizaciones' },
  { id: 'actividad', label: 'Actividad de la IA' },
  { id: 'agentes', label: 'Agentes' },
] as const
type Tab = (typeof TABS)[number]['id']

const usd = (n: number) => `$${Number(n || 0).toFixed(2)}`
const hora = (f: string) => new Date(f).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function PanelPage() {
  const { agent } = useAuth()
  const [d, setD] = useState<any>(null)
  const [tab, setTab] = useState<Tab>('salud')
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    try { setD(await fetchPanel()) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function alternar(clave: string, activa: boolean) {
    setD((p: any) => ({ ...p, automatizaciones: p.automatizaciones.map((a: any) => (a.clave === clave ? { ...a, activa } : a)) }))
    try {
      await cambiarAutomatizacion(clave, activa)
      toast.success(activa ? 'Encendida' : 'Apagada')
    } catch (e: any) { toast.error(e.message); cargar() }
  }

  if (agent && agent.role !== 'superadmin') {
    return <div className="bg-white rounded-xl border border-border p-10 text-center text-sm text-text-muted">Solo el superadmin ve el Panel de Control.</div>
  }
  if (cargando || !d) return <div className="flex items-center gap-2 text-sm text-text-muted p-10"><Loader2 size={16} className="animate-spin" /> Cargando el panel…</div>

  const caidos = d.salud.filter((s: any) => !s.ok).length
  const maxDia = Math.max(...d.costos.por_dia.map((x: any) => x.costo), 0.0001)

  return (
    <div>
      <PageHeader eyebrow="Panel de Control" title="Cómo está funcionando tu sistema"
        subtitle="Todo lo que corre solo: si está vivo, cuánto cuesta, qué decidió la IA y cómo apagarlo." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Kpi label="Servicios" value={`${d.salud.length - caidos}/${d.salud.length}`} hint={caidos ? 'Hay un servicio caído' : 'Todo respondiendo'}
          tone={caidos ? 'text-red-600' : 'text-emerald-600'} icon={<Activity size={16} className="text-text-muted" />} />
        <Kpi label="Gasto de IA del mes" value={usd(d.costos.gasto_mes)} hint={`${d.costos.porcentaje}% del tope de ${usd(d.costos.tope)}`}
          tone={d.costos.porcentaje >= 80 ? 'text-amber-600' : ''} icon={<DollarSign size={16} className="text-text-muted" />} />
        <Kpi label="Automatizaciones activas" value={`${d.automatizaciones.filter((a: any) => a.activa).length}/${d.automatizaciones.length}`}
          hint={d.falta_sql ? 'Falta aplicar el SQL 037' : 'Se pueden apagar abajo'} icon={<Workflow size={16} className="text-text-muted" />} />
        <Kpi label="Movimientos de la IA (24 h)" value={d.actividad.ultimas_24h} hint="Leads movidos de etapa solos"
          icon={<Bot size={16} className="text-text-muted" />} />
      </div>

      <div className="flex gap-6 border-b border-border mb-5 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${tab === t.id ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'salud' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border divide-y divide-border">
            {d.salud.map((s: any) => (
              <div key={s.nombre} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${s.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="text-sm font-medium">{s.nombre}</span>
                </div>
                <span className="text-xs text-text-muted tabular-nums">{s.ok ? `OK · ${s.ms} ms` : `Sin respuesta${s.error ? ` · ${s.error}` : ''}`}</span>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Contenido (últimos 30 días)</p>
              {Object.entries(d.actividad.publicaciones).map(([k, v]: any) => (
                <div key={k} className="flex justify-between text-sm py-1"><span className="text-text-muted">{k}</span><span className="tabular-nums">{v}</span></div>
              ))}
            </div>
            <div className="bg-white rounded-xl border border-border p-5">
              <p className="eyebrow mb-3">Seguimientos (últimos 30 días)</p>
              {Object.entries(d.actividad.seguimientos).map(([k, v]: any) => (
                <div key={k} className="flex justify-between text-sm py-1"><span className="text-text-muted">{k}</span><span className="tabular-nums">{v}</span></div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Últimos avisos</p>
            {d.notificaciones.length === 0 && <p className="text-sm text-text-muted">Sin avisos.</p>}
            {d.notificaciones.map((n: any) => (
              <div key={n.id} className="flex items-start justify-between gap-4 py-2 border-b border-border last:border-0">
                <div className="min-w-0">
                  <p className="text-sm truncate">{n.titulo}</p>
                  <p className="text-xs text-text-muted">{hora(n.created_at)} · {n.canal} · {n.entrega}</p>
                </div>
                <span className={`text-xs rounded-full border px-2 py-0.5 shrink-0 ${n.nivel === 'critica' ? 'bg-red-50 text-red-700 border-red-200' : n.nivel === 'importante' ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{n.nivel}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'costos' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <div className="flex items-end justify-between mb-4">
              <div>
                <p className="eyebrow">Gasto por día (30 días)</p>
                <p className="text-sm text-text-muted mt-1">{d.costos.llamadas_ia_mes} llamadas a la IA este mes</p>
              </div>
              <p className="text-sm tabular-nums">{usd(d.costos.gasto_mes)} / {usd(d.costos.tope)}</p>
            </div>
            <div className="flex items-end gap-1 h-32">
              {d.costos.por_dia.map((x: any) => (
                <div key={x.fecha} className="flex-1 group relative">
                  <div className="bg-accent/80 rounded-t" style={{ height: `${Math.max(2, (x.costo / maxDia) * 120)}px` }} />
                  <span className="hidden group-hover:block absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] bg-text text-white rounded px-1.5 py-0.5 whitespace-nowrap">{x.fecha.slice(5)} · {usd(x.costo)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Gasto del mes por módulo</p>
            {d.costos.por_modulo.length === 0 && <p className="text-sm text-text-muted">Todavía sin gasto este mes.</p>}
            {d.costos.por_modulo.map((m: any) => (
              <div key={m.modulo} className="flex items-center gap-3 py-1.5">
                <span className="text-sm w-48 truncate">{m.modulo}</span>
                <div className="flex-1 bg-surface rounded-full h-2 overflow-hidden">
                  <div className="bg-accent h-full" style={{ width: `${Math.min(100, (m.costo / Math.max(d.costos.gasto_mes, 0.0001)) * 100)}%` }} />
                </div>
                <span className="text-sm tabular-nums w-16 text-right">{usd(m.costo)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'automatizaciones' && (
        <div className="bg-white rounded-xl border border-border divide-y divide-border">
          {d.falta_sql && <p className="p-5 text-sm text-amber-700">Falta aplicar la migración <code>037</code> en Supabase para poder encender y apagar desde aquí.</p>}
          {d.automatizaciones.map((a: any) => (
            <div key={a.clave} className="flex items-start justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-sm font-medium">{a.nombre}</p>
                <p className="text-sm text-text-muted mt-0.5">{a.descripcion}</p>
                <p className="text-xs text-text-muted mt-1.5">
                  {a.ultima_ejecucion ? `Última vez: ${hora(a.ultima_ejecucion)}${a.ultimo_resultado ? ` · ${a.ultimo_resultado}` : ''}` : 'Todavía sin ejecuciones registradas'}
                </p>
              </div>
              <button onClick={() => alternar(a.clave, !a.activa)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${a.activa ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                <Power size={13} />{a.activa ? 'Encendida' : 'Apagada'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'actividad' && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3 flex items-center gap-1.5"><Bot size={13} /> Pipeline movido por la IA</p>
            {d.actividad.pipeline.length === 0 && <p className="text-sm text-text-muted">Sin movimientos todavía.</p>}
            {d.actividad.pipeline.map((p: any, i: number) => (
              <div key={i} className="py-2 border-b border-border last:border-0">
                <p className="text-sm">{p.description.replace('🤖 Pipeline automático: ', '')}</p>
                <p className="text-xs text-text-muted">{hora(p.created_at)}</p>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3 flex items-center gap-1.5"><ShieldCheck size={13} /> Mensajes revisados por el supervisor</p>
            {d.actividad.supervisor.length === 0 && <p className="text-sm text-text-muted">Sin intervenciones: todo lo enviado cumplía las reglas.</p>}
            {d.actividad.supervisor.map((p: any, i: number) => (
              <div key={i} className="py-2 border-b border-border last:border-0">
                <p className="text-sm">{p.description.replace('🛡️ Supervisor: ', '')}</p>
                <p className="text-xs text-text-muted">{hora(p.created_at)}</p>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-border p-5 md:col-span-2">
            <p className="eyebrow mb-3">Reuniones con dirección</p>
            {d.reuniones.map((r: any) => (
              <div key={r.id} className="flex justify-between gap-4 py-2 border-b border-border last:border-0">
                <p className="text-sm truncate">{r.asunto}</p>
                <p className="text-xs text-text-muted shrink-0">{r.estado} · {hora(r.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'agentes' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {d.agentes.map((a: any) => (
            <div key={a.id} className="bg-white rounded-xl border border-border p-5">
              <p className="text-sm font-medium">{a.cargo}</p>
              <p className="text-sm text-text-muted mt-1">{a.foco}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
