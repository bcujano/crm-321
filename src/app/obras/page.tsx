'use client'

// Obras: al entrar se ve el estado del portafolio (plata, avance, cobros y alertas), no un simple listado.
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, DollarSign, HardHat, Loader2, Plus, TrendingUp, Users, X } from 'lucide-react'
import { createObra, fetchAgents, fetchLeads, fetchPanelObras } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { Kpi, PageHeader } from '@/components/ui'
import type { Agent, Lead } from '@/types'
import Atajos from '@/components/Atajos'
import EstadoDatos from '@/components/EstadoDatos'
import ListaPro from '@/components/ListaPro'

const usd = (n: number) => '$' + Number(n || 0).toLocaleString('es-EC', { maximumFractionDigits: 0 })
const SEMAFORO: Record<string, { punto: string; borde: string }> = {
  rojo: { punto: 'bg-red-500', borde: 'border-red-200' },
  amarillo: { punto: 'bg-amber-500', borde: 'border-amber-200' },
  verde: { punto: 'bg-emerald-500', borde: 'border-border' },
}
const etiquetaEstado = (v: string) => { const t = String(v || '').replace(/_/g, ' ').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Sin estado' }

export default function ObrasPage() {
  const router = useRouter()
  const { isAdmin } = useAuth()
  const [d, setD] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [modal, setModal] = useState(false)
  const [agents, setAgents] = useState<Agent[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [guardando, setGuardando] = useState(false)
  const [nueva, setNueva] = useState<any>({ nombre: '', ubicacion: '', metros_cuadrados: '', presupuesto_preliminar: '', fecha_inicio: '', fecha_fin_estimada: '', agent_id: '', lead_id: '', descripcion: '' })

  const cargar = useCallback(async () => {
    try { setD(await fetchPanelObras()) } catch (e: any) { toast.error(e.message) }
    setCargando(false)
  }, [])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => {
    if (!modal) return
    fetchAgents().then((a: any) => setAgents(a.agents || a || [])).catch(() => {})
    fetchLeads().then((l: any) => setLeads(l.leads || l || [])).catch(() => {})
  }, [modal])

  async function guardar() {
    if (!nueva.nombre.trim()) return toast.error('Ponle un nombre a la obra')
    setGuardando(true)
    try {
      const creada: any = await createObra({
        ...nueva,
        metros_cuadrados: Number(nueva.metros_cuadrados) || null,
        presupuesto_preliminar: Number(nueva.presupuesto_preliminar) || null,
        agent_id: nueva.agent_id || null, lead_id: nueva.lead_id || null,
        fecha_inicio: nueva.fecha_inicio || null, fecha_fin_estimada: nueva.fecha_fin_estimada || null,
      })
      toast.success('Obra creada')
      setModal(false)
      const id = creada?.obra?.id || creada?.id
      if (id) router.push(`/obras/${id}`); else cargar()
    } catch (e: any) { toast.error(e.message) }
    setGuardando(false)
  }

  if (cargando) return <div className="flex items-center gap-2 text-sm text-text-muted p-10"><Loader2 size={16} className="animate-spin" /> Cargando tus obras…</div>

  const t = d?.totales || {}
  const alertas = (d?.obras || []).filter((o: any) => o.alertas.length && !['completada', 'cancelada'].includes(o.estado))

  return (
    <div>
      <PageHeader eyebrow="Obras" title="Cómo van tus obras"
        subtitle="Plata, avance, cobros pendientes y lo que necesita tu atención hoy."
        actions={<button onClick={() => setModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary text-white px-4 py-2 text-sm"><Plus size={15} /> Nueva obra</button>} />

      <Atajos items={[{ href: '/catalogo', label: 'Precios CAMICON' }]} />

      <EstadoDatos
        requisitos={[
          { que: 'Tareas de obra', hay: d?.cargado?.tareas ?? 1,
            desbloquea: 'el avance real, la fecha proyectada de término y las alertas de atraso no se pueden calcular' },
          { que: 'Hitos de cobro', hay: d?.cargado?.hitos ?? 1,
            desbloquea: '«Por cobrar» siempre va a decir $0 y no vas a saber qué facturar al llegar a un avance' },
          { que: 'Personal asignado', hay: d?.cargado?.personal ?? 1,
            desbloquea: 'no hay nómina ni costo de mano de obra, así que el costo final proyectado sale corto' },
        ]}
        nota="Se cargan dentro de cada obra, en sus pestañas. Con las tareas y los hitos ya cargados, este panel pasa a ser el tablero de control del portafolio: te dice qué obra se atrasa y cuánto puedes facturar esta semana."
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Kpi label="Obras activas" value={t.obras_activas || 0} hint={`${t.en_rojo || 0} en rojo`} tone={t.en_rojo ? 'text-red-600' : ''} icon={<HardHat size={15} className="text-text-muted" />} />
        <Kpi label="Avance promedio" value={`${t.avance_promedio || 0}%`} icon={<TrendingUp size={15} className="text-text-muted" />} />
        <Kpi label="Presupuesto activo" value={usd(t.presupuesto)} hint={`Gastado ${usd(t.gastado)}`} />
        <Kpi label="Por cobrar" value={usd(t.por_cobrar)} tone={t.por_cobrar ? 'text-amber-600' : ''} hint="Hitos ya alcanzados" icon={<DollarSign size={15} className="text-text-muted" />} />
        <Kpi label="Gente en obra" value={t.personal_en_obra || 0} hint={`Gasto 30 días: ${usd(t.gasto_ultimos_30)}`} icon={<Users size={15} className="text-text-muted" />} />
      </div>

      {alertas.length > 0 && (
        <div className="bg-white rounded-xl border border-border p-5 mb-6">
          <p className="eyebrow mb-3 flex items-center gap-1.5"><AlertTriangle size={13} /> Necesitan tu atención</p>
          <div className="space-y-2">
            {alertas.map((o: any) => (
              <button key={o.id} onClick={() => router.push(`/obras/${o.id}`)} className="w-full text-left flex items-start gap-3 py-2 border-b border-border last:border-0 hover:bg-surface/60">
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${SEMAFORO[o.semaforo].punto}`} />
                <span className="min-w-0">
                  <span className="text-sm font-medium">{o.nombre}</span>
                  <span className="block text-sm text-text-muted">{o.alertas.join(' · ')}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <ListaPro<any>
        id="obras" items={d?.obras || []} clave={(o: any) => o.id} nombrePlural="obras" placeholderBuscar="Buscar obra, ubicación o responsable…"
        buscar={(o: any) => `${o.nombre} ${o.ubicacion || ''} ${o.responsable || ''} ${String(o.estado)}`}
        href={(o: any) => `/obras/${o.id}`} agruparInicial="estado" ordenInicial={{ columna: 'semaforo', desc: true }}
        filtros={[
          { id: 'estado', titulo: 'Estado', botones: true, valor: (o: any) => o.estado || null, etiqueta: etiquetaEstado, orden: ['en_curso', 'planificacion', 'pausada', 'completada', 'cancelada'] },
          { id: 'semaforo', titulo: 'Semáforo', valor: (o: any) => o.semaforo || null, etiqueta: (v: string) => ({ rojo: 'En rojo', amarillo: 'En amarillo', verde: 'En verde' } as Record<string, string>)[v] || v, orden: ['rojo', 'amarillo', 'verde'] },
          { id: 'cobro', titulo: 'Cobros', valor: (o: any) => (o.por_cobrar > 0 ? 'por_cobrar' : 'al_dia'), etiqueta: (v: string) => (v === 'por_cobrar' ? 'Con hitos por cobrar' : 'Sin cobros pendientes') },
          { id: 'atraso', titulo: 'Tareas', valor: (o: any) => (o.tareas_atrasadas > 0 ? 'atrasadas' : 'al_dia'), etiqueta: (v: string) => (v === 'atrasadas' ? 'Con tareas atrasadas' : 'Sin atrasos') },
        ]}
        agrupar={[
          { id: 'estado', titulo: 'Estado', valor: (o: any) => o.estado, etiqueta: etiquetaEstado, orden: ['en_curso', 'planificacion', 'pausada', 'completada', 'cancelada'] },
          { id: 'semaforo', titulo: 'Semáforo', valor: (o: any) => o.semaforo || '', etiqueta: (v: string) => ({ rojo: 'En rojo', amarillo: 'En amarillo', verde: 'En verde' } as Record<string, string>)[v] || v, orden: ['rojo', 'amarillo', 'verde'] },
        ]}
        columnas={[
          { id: 'obra', titulo: 'Obra', orden: (o: any) => String(o.nombre).toLowerCase(), render: (o: any) => <div className="flex min-w-[200px] items-start gap-2"><span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${SEMAFORO[o.semaforo]?.punto || 'bg-gray-300'}`} /><div><p className="text-sm font-medium leading-snug">{o.nombre}</p><p className="text-xs text-text-muted">{o.ubicacion || 'Sin ubicación'}</p></div></div> },
          { id: 'estado', titulo: 'Estado', orden: (o: any) => o.estado, render: (o: any) => <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs">{etiquetaEstado(o.estado)}</span> },
          { id: 'avance', titulo: 'Avance', alinear: 'centro', orden: (o: any) => Number(o.avance) || 0, render: (o: any) => <div className="text-center text-xs tabular-nums"><b>{o.avance}%</b><div className="mx-auto mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-surface"><div className="h-full bg-accent" style={{ width: `${o.avance}%` }} /></div></div> },
          { id: 'gasto', titulo: 'Gasto / presupuesto', alinear: 'der', orden: (o: any) => (o.presupuesto ? o.gastado / o.presupuesto : null), render: (o: any) => { const pct = o.presupuesto ? (o.gastado / o.presupuesto) * 100 : 0; return <div className="text-right text-xs tabular-nums">{usd(o.gastado)} / {usd(o.presupuesto)}<div className="ml-auto mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-surface"><div className={`h-full ${pct > 100 ? 'bg-red-500' : pct > o.avance + 15 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, pct)}%` }} /></div></div> } },
          { id: 'cobrar', titulo: 'Por cobrar', alinear: 'der', ocultarMovil: true, orden: (o: any) => o.por_cobrar || 0, render: (o: any) => <span className={`text-xs tabular-nums ${o.por_cobrar > 0 ? 'font-medium text-amber-700' : 'text-text-muted'}`}>{o.por_cobrar > 0 ? usd(o.por_cobrar) : '—'}</span> },
          { id: 'atrasos', titulo: 'Atrasos', alinear: 'centro', ocultarMovil: true, orden: (o: any) => o.tareas_atrasadas || 0, render: (o: any) => <span className={`text-xs tabular-nums ${o.tareas_atrasadas > 0 ? 'font-medium text-red-600' : 'text-text-muted'}`}>{o.tareas_atrasadas > 0 ? o.tareas_atrasadas : '—'}</span> },
          { id: 'entrega', titulo: 'Entrega', ocultarMovil: true, orden: (o: any) => o.dias_para_entrega ?? null, render: (o: any) => <span className="whitespace-nowrap text-xs text-text-muted">{o.dias_para_entrega == null ? '—' : o.dias_para_entrega >= 0 ? `Faltan ${o.dias_para_entrega} días` : `${Math.abs(o.dias_para_entrega)} días tarde`}</span> },
          { id: 'semaforo', titulo: 'Semáforo', ocultarMovil: true, orden: (o: any) => ['verde', 'amarillo', 'rojo'].indexOf(o.semaforo), render: (o: any) => <span className="text-xs capitalize">{o.semaforo || '—'}</span> },
        ]}
        tarjeta={(o: any) => {
          const pct = o.presupuesto ? Math.min(100, (o.gastado / o.presupuesto) * 100) : 0
          return (
            <button onClick={() => router.push(`/obras/${o.id}`)} className={`h-full w-full text-left bg-white rounded-xl border ${SEMAFORO[o.semaforo]?.borde || 'border-border'} p-5 hover:border-accent transition`}>
              <div className="flex items-start justify-between gap-2 mb-2"><div className="min-w-0"><p className="font-medium text-sm truncate">{o.nombre}</p><p className="text-xs text-text-muted truncate">{o.ubicacion || 'Sin ubicación'} · {etiquetaEstado(o.estado)}</p></div><span className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1 ${SEMAFORO[o.semaforo]?.punto}`} /></div>
              <div className="mt-3"><div className="flex justify-between text-xs text-text-muted mb-1"><span>Avance</span><span className="tabular-nums">{o.avance}%</span></div><div className="h-1.5 rounded-full bg-surface overflow-hidden"><div className="h-full bg-accent" style={{ width: `${o.avance}%` }} /></div></div>
              <div className="mt-2"><div className="flex justify-between text-xs text-text-muted mb-1"><span>Gasto</span><span className="tabular-nums">{usd(o.gastado)} / {usd(o.presupuesto)}</span></div><div className="h-1.5 rounded-full bg-surface overflow-hidden"><div className={`h-full ${pct > 100 ? 'bg-red-500' : pct > o.avance + 15 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, pct)}%` }} /></div></div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-text-muted">{o.por_cobrar > 0 && <span className="text-amber-700">Por cobrar {usd(o.por_cobrar)}</span>}{o.tareas_atrasadas > 0 && <span className="text-red-600">{o.tareas_atrasadas} atrasada(s)</span>}{o.dias_para_entrega != null && <span>{o.dias_para_entrega >= 0 ? `Faltan ${o.dias_para_entrega} días` : `${Math.abs(o.dias_para_entrega)} días tarde`}</span>}{o.personal > 0 && <span>{o.personal} persona(s)</span>}</div>
            </button>
          )
        }}
      />

      {modal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setModal(false)}>
          <div className="bg-white rounded-xl border border-border w-full max-w-xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <p className="font-display text-xl">Nueva obra</p>
              <button onClick={() => setModal(false)} className="text-text-muted hover:text-text"><X size={18} /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {([['nombre', 'Nombre', 'sm:col-span-2'], ['ubicacion', 'Ubicación', ''], ['metros_cuadrados', 'm²', ''], ['presupuesto_preliminar', 'Presupuesto $', ''], ['fecha_inicio', 'Inicio', ''], ['fecha_fin_estimada', 'Entrega estimada', '']] as const).map(([k, label, cls]) => (
                <label key={k} className={`block ${cls}`}>
                  <span className="text-xs text-text-muted">{label}</span>
                  <input type={k.startsWith('fecha') ? 'date' : k === 'metros_cuadrados' || k === 'presupuesto_preliminar' ? 'number' : 'text'}
                    value={nueva[k]} onChange={(e) => setNueva({ ...nueva, [k]: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                </label>
              ))}
              {isAdmin && (
                <label className="block"><span className="text-xs text-text-muted">Responsable</span>
                  <select value={nueva.agent_id} onChange={(e) => setNueva({ ...nueva, agent_id: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                    <option value="">Sin asignar</option>
                    {agents.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                  </select></label>
              )}
              <label className="block"><span className="text-xs text-text-muted">Cliente (lead)</span>
                <select value={nueva.lead_id} onChange={(e) => setNueva({ ...nueva, lead_id: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm">
                  <option value="">Sin cliente</option>
                  {leads.slice(0, 200).map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                </select></label>
              <label className="block sm:col-span-2"><span className="text-xs text-text-muted">Descripción</span>
                <textarea rows={2} value={nueva.descripcion} onChange={(e) => setNueva({ ...nueva, descripcion: e.target.value })} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" /></label>
            </div>
            <button onClick={guardar} disabled={guardando} className="mt-4 w-full rounded-lg bg-primary text-white py-2.5 text-sm font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {guardando ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Crear obra
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
