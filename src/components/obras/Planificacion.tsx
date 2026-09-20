'use client'

// Cronograma, cobros y nómina de una obra. Antes vivían en una pantalla aparte ("Obras pro");
// ahora son pestañas de la misma obra, junto a Fases y Bitácora.
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Loader2, Plus, Users } from 'lucide-react'
import { accionObraPro, actualizarObraPro, fetchObraPro } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const hoy = () => new Date().toISOString().slice(0, 10)

export default function Planificacion({ obraId, vista }: { obraId: string; vista: 'cronograma' | 'cobros' | 'nomina' }) {
  const { isAdmin } = useAuth()
  const [d, setD] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [nomina, setNomina] = useState<any>(null)
  const [nuevo, setNuevo] = useState<any>({ nombre: '', responsable: '', fecha_inicio: '', fecha_fin: '', monto: '', avance_requerido: '' })

  const cargar = useCallback(async () => {
    try { setD(await fetchObraPro(obraId)) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [obraId])
  useEffect(() => { cargar() }, [cargar])

  async function crear(tipo: 'tarea' | 'hito') {
    if (!nuevo.nombre.trim()) return toast.error('Ponle nombre')
    setOcupado(true)
    try {
      const datos = tipo === 'tarea'
        ? { nombre: nuevo.nombre, responsable: nuevo.responsable || null, fecha_inicio: nuevo.fecha_inicio || null, fecha_fin: nuevo.fecha_fin || null }
        : { nombre: nuevo.nombre, monto: Number(nuevo.monto) || 0, avance_requerido: Number(nuevo.avance_requerido) || 0, fecha_estimada: nuevo.fecha_fin || null }
      await accionObraPro(obraId, { accion: tipo, datos })
      setNuevo({ nombre: '', responsable: '', fecha_inicio: '', fecha_fin: '', monto: '', avance_requerido: '' })
      toast.success(tipo === 'tarea' ? 'Tarea creada' : 'Hito creado')
      cargar()
    } catch (e: any) { toast.error(e.message) }
    setOcupado(false)
  }

  if (cargando) return <div className="flex items-center gap-2 text-sm text-text-muted p-8"><Loader2 size={16} className="animate-spin" /> Cargando…</div>
  if (!d || d.falta_sql) return <div className="bg-white rounded-xl border border-border p-8 text-sm text-text-muted">Falta aplicar la migración 037 para usar esta pestaña.</div>
  const r = d.resumen

  return (
    <div className="space-y-4">
      {d.alertas.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900 mb-1"><AlertTriangle size={15} /> Atención</p>
          <ul className="text-sm text-amber-900 list-disc pl-5 space-y-0.5">{d.alertas.map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>
        </div>
      )}

      {vista === 'cronograma' && (
        <>
          <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-end gap-2">
            <label className="text-xs text-text-muted flex-1 min-w-[180px]">Tarea
              <input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Responsable
              <input value={nuevo.responsable} onChange={(e) => setNuevo({ ...nuevo, responsable: e.target.value })} className="mt-1 w-40 rounded-lg border border-border px-3 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Inicio
              <input type="date" value={nuevo.fecha_inicio} onChange={(e) => setNuevo({ ...nuevo, fecha_inicio: e.target.value })} className="mt-1 rounded-lg border border-border px-2 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Fin
              <input type="date" value={nuevo.fecha_fin} onChange={(e) => setNuevo({ ...nuevo, fecha_fin: e.target.value })} className="mt-1 rounded-lg border border-border px-2 py-2 text-sm" /></label>
            <button onClick={() => crear('tarea')} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-2 text-sm disabled:opacity-50"><Plus size={14} /> Agregar</button>
          </div>

          <div className="bg-white rounded-xl border border-border divide-y divide-border">
            <div className="p-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <span className="text-text-muted">Ruta crítica: <b className="text-text">{r.dias_ruta_critica} días</b></span>
              <span className="text-text-muted">Tareas atrasadas: <b className={r.atrasadas ? 'text-red-600' : 'text-text'}>{r.atrasadas}</b></span>
              <span className="text-text-muted">Avance: <b className="text-text">{r.avance}%</b></span>
            </div>
            {d.tareas.length === 0 && <p className="p-5 text-sm text-text-muted">Sin tareas. Agrega la primera arriba y el sistema calcula la ruta crítica y los atrasos.</p>}
            {d.tareas.map((t: any) => {
              const critica = r.tareas_criticas.includes(t.id)
              const atrasada = t.estado !== 'completada' && t.fecha_fin && t.fecha_fin < hoy()
              return (
                <div key={t.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.nombre} {critica && <span className="text-xs text-accent">· ruta crítica</span>}</p>
                    <p className="text-xs text-text-muted">{t.responsable || 'sin responsable'} · {t.fecha_inicio || '—'} → {t.fecha_fin || '—'} · {t.avance || 0}%</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs rounded-full border px-2 py-0.5 ${atrasada ? 'bg-red-50 text-red-700 border-red-200' : t.estado === 'completada' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                      {atrasada ? 'atrasada' : t.estado}
                    </span>
                    {t.estado !== 'completada' && (
                      <button onClick={async () => { await actualizarObraPro(obraId, { tipo: 'tarea', id: t.id, cambios: { estado: 'completada', avance: 100 } }).catch((e) => toast.error(e.message)); cargar() }}
                        className="rounded-lg border border-border px-2 py-1 text-xs hover:border-accent">Completar</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {vista === 'cobros' && (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            {[['Cobrado', r.cobrado, ''], ['Listo para cobrar', r.por_cobrar, 'text-amber-600'], ['Pendiente total', r.pendiente_total, '']].map(([l, v, tono]: any) => (
              <div key={l} className="bg-white rounded-xl border border-border p-4">
                <p className="eyebrow">{l}</p><p className={`text-2xl font-semibold tabular-nums mt-1 ${tono}`}>{usd(v)}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-end gap-2">
            <label className="text-xs text-text-muted flex-1 min-w-[160px]">Hito de cobro
              <input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Anticipo 30%" className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Monto $
              <input type="number" value={nuevo.monto} onChange={(e) => setNuevo({ ...nuevo, monto: e.target.value })} className="mt-1 w-32 rounded-lg border border-border px-3 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Se cobra al % de avance
              <input type="number" value={nuevo.avance_requerido} onChange={(e) => setNuevo({ ...nuevo, avance_requerido: e.target.value })} className="mt-1 w-32 rounded-lg border border-border px-3 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Fecha estimada
              <input type="date" value={nuevo.fecha_fin} onChange={(e) => setNuevo({ ...nuevo, fecha_fin: e.target.value })} className="mt-1 rounded-lg border border-border px-2 py-2 text-sm" /></label>
            <button onClick={() => crear('hito')} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-2 text-sm disabled:opacity-50"><Plus size={14} /> Agregar</button>
          </div>

          <div className="bg-white rounded-xl border border-border divide-y divide-border">
            {d.hitos.length === 0 && <p className="p-5 text-sm text-text-muted">Sin hitos de cobro. Cárgalos y el sistema te avisa cuándo toca cobrar según el avance real.</p>}
            {d.hitos.map((h: any) => {
              const listo = h.estado !== 'cobrado' && Number(h.avance_requerido || 0) <= r.avance
              return (
                <div key={h.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{h.nombre}</p>
                    <p className="text-xs text-text-muted">Se cobra al {h.avance_requerido}% · estimado {h.fecha_estimada || '—'}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm tabular-nums">{usd(h.monto)}</span>
                    {h.estado === 'cobrado' ? <span className="text-xs text-emerald-700">cobrado</span>
                      : listo && isAdmin ? (
                        <button onClick={async () => { await actualizarObraPro(obraId, { tipo: 'hito', id: h.id, cambios: { estado: 'cobrado', fecha_cobro: hoy() } }).catch((e) => toast.error(e.message)); cargar() }}
                          className="rounded-lg border border-amber-300 bg-amber-50 text-amber-800 px-2.5 py-1 text-xs">Cobrar ahora</button>
                      ) : <span className="text-xs text-text-muted">pendiente</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {vista === 'nomina' && (
        <>
          <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-end gap-2">
            <label className="text-xs text-text-muted">Desde<input type="date" value={nuevo.fecha_inicio} onChange={(e) => setNuevo({ ...nuevo, fecha_inicio: e.target.value })} className="block mt-1 rounded-lg border border-border px-2 py-2 text-sm" /></label>
            <label className="text-xs text-text-muted">Hasta<input type="date" value={nuevo.fecha_fin} onChange={(e) => setNuevo({ ...nuevo, fecha_fin: e.target.value })} className="block mt-1 rounded-lg border border-border px-2 py-2 text-sm" /></label>
            <button onClick={async () => {
              if (!nuevo.fecha_inicio || !nuevo.fecha_fin) return toast.error('Elige las dos fechas')
              setOcupado(true)
              try { setNomina(await accionObraPro(obraId, { accion: 'nomina', desde: nuevo.fecha_inicio, hasta: nuevo.fecha_fin })) } catch (e: any) { toast.error(e.message) }
              setOcupado(false)
            }} disabled={ocupado} className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-white px-3 py-2 text-sm disabled:opacity-50">
              {ocupado ? <Loader2 size={14} className="animate-spin" /> : <Users size={14} />} Calcular con la asistencia
            </button>
          </div>

          {nomina && (
            <div className="bg-white rounded-xl border border-border p-5">
              <div className="flex justify-between items-end mb-3">
                <p className="eyebrow">Borrador de nómina</p>
                <p className="text-lg font-semibold tabular-nums">{usd(nomina.total_neto)}</p>
              </div>
              {nomina.nomina.length === 0 ? <p className="text-sm text-text-muted">No hay asistencia registrada en ese período (se carga en la pestaña Personal).</p> : (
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
              )}
            </div>
          )}

          <div className="bg-white rounded-xl border border-border p-5">
            <p className="eyebrow mb-3">Nóminas guardadas</p>
            {d.nomina.length === 0 && <p className="text-sm text-text-muted">Todavía ninguna.</p>}
            {d.nomina.map((n: any) => (
              <div key={n.id} className="flex justify-between gap-3 py-2 border-b border-border last:border-0 text-sm">
                <span>{n.periodo_inicio} → {n.periodo_fin} · {n.tipo_contrato}</span>
                <span className="tabular-nums">{usd(n.neto)} · {n.estado}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
