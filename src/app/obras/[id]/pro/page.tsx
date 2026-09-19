'use client'

// Obras pro: cronograma con ruta crítica, cobros al cliente, control de gastos, materiales con precios reales y nómina.
import { use, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowLeft, Calculator, CalendarClock, DollarSign, Loader2, Sparkles, Users } from 'lucide-react'
import { accionObraPro, fetchObraPro, actualizarObraPro } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const TABS = ['Resumen', 'Cronograma', 'Cobros', 'Materiales', 'Nómina'] as const

export default function ObraProPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { isAdmin } = useAuth()
  const [d, setD] = useState<any>(null)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Resumen')
  const [plan, setPlan] = useState('')
  const [pedido, setPedido] = useState('')
  const [materiales, setMateriales] = useState<any>(null)
  const [nomina, setNomina] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState('')

  const cargar = useCallback(async () => {
    try { setD(await fetchObraPro(id)) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [id])
  useEffect(() => { cargar() }, [cargar])

  async function accion(nombre: string, cuerpo: any, luego: (r: any) => void) {
    setOcupado(nombre)
    try { luego(await accionObraPro(id, { accion: nombre, ...cuerpo })) } catch (e: any) { toast.error(e.message) }
    setOcupado('')
  }

  if (cargando) return <div className="flex items-center gap-2 text-sm text-text-muted p-10"><Loader2 size={16} className="animate-spin" /> Cargando la obra…</div>
  if (!d) return <div className="p-10 text-sm text-text-muted">No se pudo cargar.</div>
  if (d.falta_sql) return <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted">Falta aplicar la migración 037 para activar Obras pro.</div>

  const r = d.resumen
  const desvio = r.presupuesto ? Math.round((r.gastado / r.presupuesto) * 100) - Math.round(r.avance) : 0
  const maxCurva = Math.max(...d.curva.map((c: any) => c.acumulado), 1)

  return (
    <div>
      <Link href={`/obras/${id}`} className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text mb-3"><ArrowLeft size={14} /> Volver a la obra</Link>
      <PageHeader eyebrow="Obras pro" title={d.obra.nombre}
        subtitle="Cronograma, cobros, gastos y nómina en un solo lugar. Los cálculos salen de los datos reales de la obra."
        actions={<button onClick={() => accion('plan_semanal', {}, (x) => { setPlan(x.plan); setTab('Resumen') })} disabled={!!ocupado}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-2 text-sm disabled:opacity-50">
          {ocupado === 'plan_semanal' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Plan de la semana
        </button>} />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Kpi label="Avance" value={`${r.avance}%`} icon={<CalendarClock size={15} className="text-text-muted" />} />
        <Kpi label="Presupuesto" value={usd(r.presupuesto)} hint={r.presupuesto ? `Gastado ${usd(r.gastado)}` : 'Sin presupuesto cargado'} />
        <Kpi label="Disponible" value={usd(r.disponible)} tone={r.disponible < 0 ? 'text-red-600' : ''} hint={desvio > 10 ? `Gasto ${desvio}% por encima del avance` : 'Gasto alineado al avance'} />
        <Kpi label="Por cobrar" value={usd(r.por_cobrar)} hint={`Cobrado ${usd(r.cobrado)}`} tone={r.por_cobrar > 0 ? 'text-amber-600' : ''} icon={<DollarSign size={15} className="text-text-muted" />} />
        <Kpi label="Ruta crítica" value={`${r.dias_ruta_critica} d`} hint={`${r.atrasadas} tarea(s) atrasada(s)`} />
      </div>

      {d.alertas.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 mb-6">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900 mb-1"><AlertTriangle size={15} /> Atención</p>
          <ul className="text-sm text-amber-900 list-disc pl-5 space-y-0.5">{d.alertas.map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>
        </div>
      )}

      <div className="flex gap-6 border-b border-border mb-5 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition ${tab === t ? 'border-accent text-text' : 'border-transparent text-text-muted hover:text-text'}`}>{t}</button>
        ))}
      </div>

      {tab === 'Resumen' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Gasto acumulado por semana</p>
            {d.curva.length === 0 && <p className="text-sm text-text-muted">Todavía no hay gastos registrados.</p>}
            <div className="flex items-end gap-1 h-32">
              {d.curva.map((c: any) => (
                <div key={c.semana} className="flex-1 group relative">
                  <div className="bg-accent/80 rounded-t" style={{ height: `${Math.max(3, (c.acumulado / maxCurva) * 120)}px` }} />
                  <span className="hidden group-hover:block absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] bg-text text-white rounded px-1.5 py-0.5 whitespace-nowrap">{c.semana.slice(5)} · {usd(c.acumulado)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1 text-sm">
              {Object.entries(r.desglose).map(([k, v]: any) => (
                <div key={k} className="flex justify-between"><span className="text-text-muted capitalize">{k}</span><span className="tabular-nums">{usd(v)}</span></div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Plan de la semana</p>
            {!plan && <p className="text-sm text-text-muted">Pulsa "Plan de la semana" y el Gerente de Obra IA lo arma con los datos reales.</p>}
            {plan && <div className="text-sm whitespace-pre-line">{plan}</div>}
          </div>
        </div>
      )}

      {tab === 'Cronograma' && (
        <div className="bg-white rounded-xl border border-border divide-y divide-border">
          {d.tareas.length === 0 && <p className="p-5 text-sm text-text-muted">Sin tareas todavía.</p>}
          {d.tareas.map((t: any) => {
            const critica = r.tareas_criticas.includes(t.id)
            const atrasada = t.estado !== 'completada' && t.fecha_fin && t.fecha_fin < new Date().toISOString().slice(0, 10)
            return (
              <div key={t.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{t.nombre} {critica && <span className="text-xs text-accent">· ruta crítica</span>}</p>
                  <p className="text-xs text-text-muted">{t.responsable || 'sin responsable'} · {t.fecha_inicio || '—'} → {t.fecha_fin || '—'} · {t.avance || 0}%</p>
                </div>
                <span className={`text-xs rounded-full border px-2 py-0.5 shrink-0 ${atrasada ? 'bg-red-50 text-red-700 border-red-200' : t.estado === 'completada' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                  {atrasada ? 'atrasada' : t.estado}
                </span>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'Cobros' && (
        <div className="bg-white rounded-xl border border-border divide-y divide-border">
          {d.hitos.length === 0 && <p className="p-5 text-sm text-text-muted">Sin hitos de pago cargados. Cárgalos para saber cuándo cobrar.</p>}
          {d.hitos.map((h: any) => {
            const listo = h.estado !== 'cobrado' && Number(h.avance_requerido || 0) <= r.avance
            return (
              <div key={h.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{h.nombre}</p>
                  <p className="text-xs text-text-muted">Se cobra al {h.avance_requerido}% de avance · estimado {h.fecha_estimada || '—'}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm tabular-nums">{usd(h.monto)}</span>
                  {listo && isAdmin && (
                    <button onClick={async () => { await actualizarObraPro(id, { tipo: 'hito', id: h.id, cambios: { estado: 'cobrado', fecha_cobro: new Date().toISOString().slice(0, 10) } }).catch((e) => toast.error(e.message)); cargar() }}
                      className="rounded-lg border border-border px-2.5 py-1 text-xs hover:border-accent">Marcar cobrado</button>
                  )}
                  {h.estado === 'cobrado' && <span className="text-xs text-emerald-700">cobrado</span>}
                  {listo && <span className="text-xs text-amber-700">listo para cobrar</span>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'Materiales' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-2">Cálculo con la base de precios real (CAMICON)</p>
            <p className="text-sm text-text-muted mb-3">Escríbelo como lo dirías en obra. Ejemplo: "losa de 80 m2 de 20 cm" o "mampostería de bloque para 45 m2".</p>
            <div className="flex gap-2">
              <input value={pedido} onChange={(e) => setPedido(e.target.value)} placeholder="losa de 80 m2 de 20 cm"
                className="flex-1 rounded-lg border border-border px-3 py-2 text-sm" />
              <button onClick={() => accion('materiales', { pedido }, setMateriales)} disabled={!pedido || !!ocupado}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-2 text-sm disabled:opacity-50">
                {ocupado === 'materiales' ? <Loader2 size={14} className="animate-spin" /> : <Calculator size={14} />} Calcular
              </button>
            </div>
          </div>
          {materiales && (
            <div className="bg-white rounded-xl border border-border p-5">
              <div className="flex justify-between items-end mb-3">
                <p className="eyebrow">Resultado</p>
                <p className="text-lg font-semibold tabular-nums">{usd(materiales.total)}</p>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-text-muted text-xs"><th className="pb-2">Rubro</th><th>Cantidad</th><th>Unitario</th><th className="text-right">Costo</th></tr></thead>
                <tbody>
                  {materiales.items.map((i: any, k: number) => (
                    <tr key={k} className="border-t border-border">
                      <td className="py-2 pr-3">{i.descripcion}<br /><span className="text-xs text-text-muted">{i.formula}</span></td>
                      <td className="tabular-nums">{i.cantidad} {i.unidad}</td>
                      <td className="tabular-nums">{usd(i.costo_unitario)}</td>
                      <td className="text-right tabular-nums">{usd(i.costo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {materiales.supuestos?.length > 0 && (
                <div className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="font-medium mb-1">Supuestos (verifícalos):</p>
                  <ul className="list-disc pl-4">{materiales.supuestos.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'Nómina' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Calcular el período con la asistencia registrada</p>
            <div className="flex flex-wrap gap-2 items-end">
              <label className="text-xs text-text-muted">Desde<input type="date" id="desde" className="block mt-1 rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
              <label className="text-xs text-text-muted">Hasta<input type="date" id="hasta" className="block mt-1 rounded-lg border border-border px-2 py-1.5 text-sm" /></label>
              <button onClick={() => {
                const desde = (document.getElementById('desde') as HTMLInputElement).value
                const hasta = (document.getElementById('hasta') as HTMLInputElement).value
                if (!desde || !hasta) return toast.error('Elige las dos fechas')
                accion('nomina', { desde, hasta }, setNomina)
              }} disabled={!!ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-2 text-sm disabled:opacity-50">
                {ocupado === 'nomina' ? <Loader2 size={14} className="animate-spin" /> : <Users size={14} />} Calcular
              </button>
            </div>
          </div>
          {nomina && (
            <div className="bg-white rounded-xl border border-border p-5">
              <div className="flex justify-between items-end mb-3">
                <p className="eyebrow">Borrador de nómina</p>
                <p className="text-lg font-semibold tabular-nums">{usd(nomina.total_neto)}</p>
              </div>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-text-muted text-xs"><th className="pb-2">Trabajador</th><th>Días</th><th>Extras</th><th>Bruto</th><th>IESS</th><th className="text-right">Neto</th></tr></thead>
                <tbody>
                  {nomina.nomina.map((n: any, k: number) => (
                    <tr key={k} className="border-t border-border">
                      <td className="py-2">{n.nombre}<br /><span className="text-xs text-text-muted">{n.tipo_contrato}</span></td>
                      <td className="tabular-nums">{n.dias}</td><td className="tabular-nums">{n.horas_extra} h</td>
                      <td className="tabular-nums">{usd(n.bruto)}</td><td className="tabular-nums">{usd(n.aporte_iess)}</td>
                      <td className="text-right tabular-nums">{usd(n.neto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {nomina.nomina.length === 0 && <p className="text-sm text-text-muted">No hay asistencia registrada en ese período.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
