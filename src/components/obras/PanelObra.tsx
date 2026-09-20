'use client'

// Panel de la obra: lo primero que ve el constructor al abrirla. Plazo, plata, gente, materiales y riesgos
// en una sola pantalla. Los detalles quedan en las pestañas de abajo.
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Loader2, Sparkles } from 'lucide-react'
import { accionObraPro, fetchObraPro } from '@/lib/api'
import { toast } from '@/lib/toast'

const usd = (n: number | null | undefined) => (n == null ? '—' : '$' + Number(n).toLocaleString('es-EC', { maximumFractionDigits: 0 }))
const pct = (n: number | null | undefined) => (n == null ? '—' : `${Number(n).toFixed(1)}%`)

function Dato({ label, valor, detalle, tono = '' }: { label: string; valor: React.ReactNode; detalle?: React.ReactNode; tono?: string }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <p className="eyebrow">{label}</p>
      <p className={`text-[1.6rem] leading-tight font-semibold tabular-nums mt-1 ${tono}`}>{valor}</p>
      {detalle && <p className="text-xs text-text-muted mt-1">{detalle}</p>}
    </div>
  )
}

export default function PanelObra({ obraId }: { obraId: string }) {
  const [d, setD] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [plan, setPlan] = useState('')
  const [pidiendo, setPidiendo] = useState(false)

  const cargar = useCallback(async () => {
    try { setD(await fetchObraPro(obraId)) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [obraId])
  useEffect(() => { cargar() }, [cargar])

  if (cargando) return <div className="flex items-center gap-2 text-sm text-text-muted p-6"><Loader2 size={16} className="animate-spin" /> Cargando indicadores…</div>
  if (!d || d.falta_sql) return null

  const r = d.resumen, i = d.indicadores || {}
  const maxCurva = Math.max(...(d.curva || []).map((c: any) => c.acumulado), 1)
  const gastoPct = r.presupuesto ? (r.gastado / r.presupuesto) * 100 : 0
  const atrasoAvance = i.desvio_avance != null && i.desvio_avance < -5
  const atrasoFecha = i.atraso_proyectado_dias != null && i.atraso_proyectado_dias > 0

  return (
    <div className="space-y-4 mb-6">
      {/* Plazo y dinero, lo que decide si la obra va bien */}
      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <Dato label="Avance real" valor={pct(r.avance)}
          detalle={i.avance_planificado != null ? `Planificado ${pct(i.avance_planificado)} · ${i.desvio_avance > 0 ? 'adelantado' : 'atrasado'} ${Math.abs(i.desvio_avance).toFixed(1)} pts` : 'Sin fechas para comparar'}
          tono={atrasoAvance ? 'text-red-600' : ''} />
        <Dato label="Termina" valor={i.fecha_fin_proyectada || '—'}
          detalle={i.dias_para_entrega != null ? (atrasoFecha ? `${i.atraso_proyectado_dias} días tarde` : `Plan: ${d.obra.fecha_fin_estimada || '—'}`) : 'Sin fecha de entrega'}
          tono={atrasoFecha ? 'text-red-600' : ''} />
        <Dato label="Presupuesto" valor={usd(r.presupuesto)} detalle={i.presupuesto_por_m2 ? `${usd(i.presupuesto_por_m2)}/m²` : 'Sin m² cargados'} />
        <Dato label="Gastado" valor={usd(r.gastado)} detalle={`${gastoPct.toFixed(0)}% del presupuesto · ${usd(i.costo_por_m2)}/m²`}
          tono={gastoPct > 100 ? 'text-red-600' : gastoPct > r.avance + 15 ? 'text-amber-600' : ''} />
        <Dato label="Costo final proyectado" valor={usd(i.costo_final_proyectado)}
          detalle={i.desvio_costo_pct != null ? `${i.desvio_costo_pct > 0 ? '+' : ''}${i.desvio_costo_pct}% vs presupuesto` : 'Falta avance o gasto'}
          tono={Number(i.desvio_costo_pct) > 5 ? 'text-red-600' : Number(i.desvio_costo_pct) < -5 ? 'text-emerald-600' : ''} />
        <Dato label="Por cobrar" valor={usd(r.por_cobrar)} detalle={`Cobrado ${usd(r.cobrado)} · pendiente ${usd(r.pendiente_total)}`}
          tono={r.por_cobrar > 0 ? 'text-amber-600' : ''} />
      </div>

      {/* Gente, proveedores y materiales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <Dato label="Gente en obra" valor={i.personal_activo || 0} detalle={`${usd(i.costo_diario_personal)}/día · ${Math.round(i.jornales_30_dias || 0)} jornales en 30 días`} />
        <Dato label="Gasto 7 días" valor={usd(i.gasto_7_dias)} detalle={`30 días: ${usd(i.gasto_30_dias)}`} />
        <Dato label="Entregas pendientes" valor={i.entregas_pendientes || 0} detalle={i.entregas_atrasadas ? `${i.entregas_atrasadas} atrasada(s)` : 'Al día'} tono={i.entregas_atrasadas ? 'text-red-600' : ''} />
        <Dato label="Pagos a proveedor" valor={usd(i.monto_pagos_pendientes)} detalle={i.pagos_vencidos ? `${i.pagos_vencidos} vencido(s)` : `${i.pagos_por_vencer || 0} vencen esta semana`} tono={i.pagos_vencidos ? 'text-red-600' : ''} />
        <Dato label="Ruta crítica" valor={`${r.dias_ruta_critica} d`} detalle={`${r.atrasadas} tarea(s) atrasada(s) · ritmo ${i.ritmo_pct_dia ?? '—'} %/día`} tono={r.atrasadas ? 'text-amber-600' : ''} />
        <Dato label="Checklists" valor={i.checklists_total ? `${i.checklists_cumplidos}/${i.checklists_total}` : '—'} detalle={`${i.compras_abiertas || 0} compra(s) abierta(s) · ${i.proveedores || 0} proveedor(es)`} />
      </div>

      {d.alertas?.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900 mb-1"><AlertTriangle size={15} /> Atención</p>
          <ul className="text-sm text-amber-900 list-disc pl-5 space-y-0.5">{d.alertas.map((a: string, k: number) => <li key={k}>{a}</li>)}</ul>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Avance por fase */}
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-3">Avance por fase</p>
          {(d.fases || []).length === 0 && <p className="text-sm text-text-muted">Sin fases cargadas.</p>}
          {(d.fases || []).map((f: any) => (
            <div key={f.id} className="mb-2.5 last:mb-0">
              <div className="flex justify-between text-xs mb-1"><span className="truncate pr-2">{f.nombre}</span><span className="tabular-nums text-text-muted">{Number(f.avance || 0).toFixed(0)}%</span></div>
              <div className="h-1.5 rounded-full bg-surface overflow-hidden"><div className="h-full bg-accent" style={{ width: `${Math.min(100, Number(f.avance || 0))}%` }} /></div>
            </div>
          ))}
        </div>

        {/* Curva de gasto */}
        <div className="bg-white rounded-xl border border-border p-5">
          <p className="eyebrow mb-3">Gasto acumulado por semana</p>
          {(d.curva || []).length === 0 ? <p className="text-sm text-text-muted">Sin gastos registrados todavía.</p> : (
            <div className="flex items-end gap-1 h-28">
              {d.curva.map((c: any) => (
                <div key={c.semana} className="flex-1 group relative">
                  <div className="bg-accent/80 rounded-t" style={{ height: `${Math.max(3, (c.acumulado / maxCurva) * 108)}px` }} />
                  <span className="hidden group-hover:block absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] bg-text text-white rounded px-1.5 py-0.5 whitespace-nowrap">{c.semana.slice(5)} · {usd(c.acumulado)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3 space-y-1 text-xs">
            {Object.entries(r.desglose || {}).map(([k, v]: any) => (
              <div key={k} className="flex justify-between"><span className="text-text-muted capitalize">{k}</span><span className="tabular-nums">{usd(v)}</span></div>
            ))}
          </div>
        </div>

        {/* Lo que viene */}
        <div className="bg-white rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="eyebrow">Lo que viene</p>
            <button onClick={async () => {
              setPidiendo(true)
              try { setPlan((await accionObraPro(obraId, { accion: 'plan_semanal' })).plan) } catch (e: any) { toast.error(e.message) }
              setPidiendo(false)
            }} disabled={pidiendo} className="inline-flex items-center gap-1.5 text-xs text-accent disabled:opacity-50">
              {pidiendo ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} Plan de la semana
            </button>
          </div>
          {plan ? <div className="text-sm whitespace-pre-line max-h-64 overflow-y-auto">{plan}</div> : (
            <div className="space-y-2 text-sm">
              {(d.esta_semana || []).slice(0, 4).map((t: any) => (
                <div key={t.id} className="flex justify-between gap-2"><span className="truncate">{t.nombre}</span><span className="text-xs text-text-muted shrink-0">{t.fecha_fin || t.fecha_inicio || ''}</span></div>
              ))}
              {(d.proximas_entregas || []).slice(0, 3).map((e: any) => (
                <div key={e.id} className="flex justify-between gap-2"><span className="truncate">📦 {e.material}</span><span className="text-xs text-text-muted shrink-0">{e.fecha_programada}</span></div>
              ))}
              {(d.pagos_pendientes || []).slice(0, 3).map((p: any) => (
                <div key={p.id} className="flex justify-between gap-2"><span className="truncate">💵 {p.concepto}</span><span className="text-xs text-text-muted shrink-0">{usd(p.monto)} · {p.fecha_vencimiento}</span></div>
              ))}
              {(d.ultimos_gastos || []).slice(0, 3).map((g: any) => (
                <div key={g.id} className="flex justify-between gap-2 text-text-muted"><span className="truncate">{g.descripcion}</span><span className="text-xs shrink-0">{usd(g.monto)}</span></div>
              ))}
              {!(d.esta_semana || []).length && !(d.proximas_entregas || []).length && !(d.pagos_pendientes || []).length && (
                <p className="text-sm text-text-muted">Nada programado. Carga tareas en Cronograma y entregas en Entregas.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
