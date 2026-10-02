'use client'

// Pestaña «Economía» del curso: costos, proyección de ganancia, sala llena y lo vendido hoy. Solo para quien administra.
import { Plus, Trash2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { dinero } from '@/lib/academy/precios'
import { escenario, puntoEquilibrio, precioMinimoLleno, costosFijos, costoPorAlumno, mezclaPorDefecto, type Economia, type CostoExtra } from '@/lib/academy/economia'
import type { Curso, Precio } from '@/lib/academy/tipos'

const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20'
const redondo = (n: number) => Math.round(n * 100) / 100

function Campo({ label, children, ayuda }: { label: string; children: React.ReactNode; ayuda?: string }) {
  return <label className="block"><span className="block text-xs font-medium text-text-muted mb-1">{label} {ayuda && <Ayuda termino={ayuda} />}</span>{children}</label>
}
function Fila({ t, v, fuerte = false }: { t: string; v: string; fuerte?: boolean }) {
  return <div className={`flex justify-between text-sm py-1.5 ${fuerte ? 'font-semibold border-t border-border mt-1 pt-2' : ''}`}><span className="text-text-muted">{t}</span><span className="tabular-nums">{v}</span></div>
}
function Tarjeta({ titulo, sub, e }: { titulo: string; sub: string; e: ReturnType<typeof escenario> }) {
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <p className="eyebrow">{titulo}</p><p className="text-xs text-text-muted mb-3">{sub}</p>
      <Fila t="Alumnos" v={String(e.alumnos)} /><Fila t="Ingresos" v={dinero(e.ingresos)} />
      <Fila t="Costos fijos" v={'−' + dinero(e.costos_fijos)} /><Fila t="Costos por alumno" v={'−' + dinero(e.costos_variables)} /><Fila t="Comisión de pago" v={'−' + dinero(redondo(e.comision))} />
      <Fila t="Ganancia" v={dinero(redondo(e.utilidad))} fuerte />
      <p className={`text-xs mt-1 ${e.utilidad < 0 ? 'text-red-600' : 'text-text-muted'}`}>
        {e.margen_pct != null ? `Margen ${e.margen_pct.toFixed(0)}%` : 'Sin ventas'}{e.utilidad_por_alumno != null ? ` · ${dinero(redondo(e.utilidad_por_alumno))} por alumno` : ''}
      </p>
    </div>
  )
}

export default function TabEconomia({ c, precios, porEtapa, cambiar }: { c: Curso; precios: Precio[]; porEtapa: Record<string, number>; cambiar: (p: Partial<Curso>) => void }) {
  const eco: Economia = (c.contenido as { economia?: Economia })?.economia || {}
  const set = (p: Partial<Economia>) => cambiar({ contenido: { ...c.contenido, economia: { ...eco, ...p } } })
  const etapas = precios.filter((p) => p.id && p.activo).map((p) => ({ id: p.id, nombre: p.nombre, precio: Number(p.precio), orden: p.orden }))
  const cupo = c.cupo || 0
  const costos: CostoExtra[] = eco.costos || []
  const setCosto = (i: number, p: Partial<CostoExtra>) => set({ costos: costos.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const mezcla = eco.mezcla && Object.values(eco.mezcla).some((v) => v > 0) ? eco.mezcla : mezclaPorDefecto(etapas, cupo)
  const esperado = escenario(eco, etapas, mezcla)
  const ultima = etapas[etapas.length - 1]
  const lleno = ultima && cupo ? escenario(eco, etapas, { [ultima.id]: cupo }) : null
  const real = escenario(eco, etapas, porEtapa)
  const precioRef = esperado.alumnos ? esperado.ingresos / esperado.alumnos : ultima?.precio || 0
  const eq = puntoEquilibrio(eco, precioRef)
  const pmin = precioMinimoLleno(eco, cupo)
  const sinCosto = costosFijos(eco) === 0 && costoPorAlumno(eco) === 0

  return (
    <div className="grid gap-5 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-4">
        <h2 className="font-semibold sm:col-span-4">Costos del curso <Ayuda termino="costos_curso" /></h2>
        <Campo label="Aforo del lugar (cupo)" ayuda="aforo"><input type="number" className={entrada} value={c.cupo ?? ''} onChange={(e) => cambiar({ cupo: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Costo del lugar (USD)"><input type="number" step="0.01" className={entrada} value={eco.costo_lugar ?? ''} onChange={(e) => set({ costo_lugar: e.target.value ? Number(e.target.value) : undefined })} /></Campo>
        <Campo label="Honorario del speaker (USD)"><input type="number" step="0.01" className={entrada} value={eco.speaker ?? ''} onChange={(e) => set({ speaker: e.target.value ? Number(e.target.value) : undefined })} /></Campo>
        <Campo label="Comisión del medio de pago (%)" ayuda="comision_pasarela"><input type="number" step="0.01" className={entrada} value={eco.comision_pasarela_pct ?? ''} onChange={(e) => set({ comision_pasarela_pct: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></Campo>
        <div className="sm:col-span-4">
          <p className="text-xs font-medium text-text-muted mb-2">Otros costos (refrigerio, material, publicidad, certificados…)</p>
          <div className="grid gap-2">
            {costos.map((x, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_120px_160px_auto]">
                <input className={entrada} placeholder="Concepto" value={x.concepto} onChange={(e) => setCosto(i, { concepto: e.target.value })} />
                <input type="number" step="0.01" className={entrada} placeholder="USD" value={x.monto || ''} onChange={(e) => setCosto(i, { monto: Number(e.target.value) })} />
                <select className={entrada} value={x.tipo} onChange={(e) => setCosto(i, { tipo: e.target.value as CostoExtra['tipo'] })}><option value="fijo">Fijo</option><option value="por_alumno">Por alumno</option></select>
                <button type="button" onClick={() => set({ costos: costos.filter((_, j) => j !== i) })} className="p-2 text-red-500" aria-label="Quitar costo"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => set({ costos: [...costos, { concepto: '', monto: 0, tipo: 'fijo' }] })} className="mt-3 text-sm text-accent inline-flex items-center gap-1"><Plus size={14} /> Agregar costo</button>
        </div>
      </div>

      {sinCosto && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">Aún no cargas costos: la ganancia de abajo es igual a los ingresos. Escribe al menos el lugar y el speaker para que la cuenta sea real.</p>}

      <div className="bg-white rounded-xl border border-border p-5">
        <h2 className="font-semibold mb-1">¿Cuántos alumnos esperas por etapa de precio?</h2>
        <p className="text-xs text-text-muted mb-3">Sirve para proyectar la ganancia. Si lo dejas vacío se asume todo el cupo al precio normal (lo más prudente).</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {etapas.map((x) => (
            <Campo key={x.id} label={`${x.nombre} · ${dinero(x.precio)}`}><input type="number" min={0} className={entrada} value={eco.mezcla?.[x.id] ?? ''} onChange={(e) => set({ mezcla: { ...(eco.mezcla || {}), [x.id]: Number(e.target.value) } })} placeholder="0" /></Campo>
          ))}
          {!etapas.length && <p className="text-sm text-text-muted sm:col-span-3">Guarda primero las etapas de precio en «Precios y fechas».</p>}
        </div>
        {cupo > 0 && esperado.alumnos > cupo && <p className="text-xs text-red-600 mt-2">Pusiste {esperado.alumnos} alumnos y el aforo es {cupo}.</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Tarjeta titulo="Tu proyección" sub="Con los alumnos que esperas" e={esperado} />
        {lleno && ultima && <Tarjeta titulo="Sala llena" sub={`${cupo} alumnos al precio ${ultima.nombre.toLowerCase()}`} e={lleno} />}
        <Tarjeta titulo="Lo vendido hoy" sub="Solo pagos confirmados" e={real} />
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-2 text-sm">
        <h2 className="font-semibold mb-1">Para decidir <Ayuda termino="punto_equilibrio" /></h2>
        <p>
          {eq == null
            ? 'Con este precio no se cubren los costos por alumno: sube el precio o baja los costos.'
            : <>Necesitas vender <b>{eq}</b> lugar{eq === 1 ? '' : 'es'} para no perder{cupo ? <> ({Math.round((eq / cupo) * 100)}% del aforo de {cupo})</> : ''}.{cupo > 0 && eq > cupo ? <span className="text-red-600"> Es más que el aforo: con este lugar no se puede ganar a este precio.</span> : ''}</>}
        </p>
        {pmin != null && !sinCosto && <p>Llenando la sala, el precio mínimo por persona para cubrir todo es <b>{dinero(redondo(pmin))}</b>.</p>}
        <p className="text-xs text-text-muted">Todo sale de lo que cargaste aquí y de las ventas confirmadas. Margen <Ayuda termino="margen_curso" /></p>
      </div>
      <Campo label="Notas (solo dirección)"><textarea rows={2} className={entrada} value={eco.notas || ''} onChange={(e) => set({ notas: e.target.value })} placeholder="Ej. el speaker cobra por hora; el lugar pide anticipo del 50%…" /></Campo>
    </div>
  )
}
