'use client'

// Pestaña «Economía» del curso: costos (fijos, por alumno, % de ventas, por hora…), comisión y recargo del medio de pago,
// valor del objetivo de negocio, proyección, sala llena y lo vendido hoy. Solo para quien administra.
import { Plus, Trash2 } from 'lucide-react'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import { lecturasEconomiaCurso } from '@/lib/lecturas-academy'
import { dinero } from '@/lib/academy/precios'
import {
  escenario, puntoEquilibrio, precioMinimoLleno, mezclaPorDefecto, normalizar, valorObjetivo, montoLink,
  NOMBRE_BASE, UNIDAD_BASE, type Economia, type CostoExtra, type BaseCosto, type BaseExtra, type Concepto,
} from '@/lib/academy/economia'
import { objetivoDe, type MetaNegocio } from '@/lib/academy/objetivos'
import type { Curso, Precio } from '@/lib/academy/tipos'

const entrada = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/20'
const redondo = (n: number) => Math.round(n * 100) / 100
const BASES: BaseCosto[] = ['fijo', 'porcentaje_ventas', 'por_alumno', 'por_sesion', 'por_hora']
const BASES_EXTRA: BaseExtra[] = ['fijo', 'porcentaje_ventas', 'por_alumno', 'por_sesion', 'por_hora', 'porcentaje_utilidad']

function Campo({ label, children, ayuda }: { label: string; children: React.ReactNode; ayuda?: string }) {
  return <label className="block"><span className="block text-xs font-medium text-text-muted mb-1">{label} {ayuda && <Ayuda termino={ayuda} />}</span>{children}</label>
}
function Fila({ t, v, fuerte = false, suave = false }: { t: string; v: string; fuerte?: boolean; suave?: boolean }) {
  return <div className={`flex justify-between text-sm py-1 ${fuerte ? 'font-semibold border-t border-border mt-1 pt-2' : ''} ${suave ? 'text-text-muted' : ''}`}><span className={suave ? '' : 'text-text-muted'}>{t}</span><span className="tabular-nums">{v}</span></div>
}
function Tarjeta({ titulo, sub, e, pctLink }: { titulo: string; sub: string; e: ReturnType<typeof escenario>; pctLink: number }) {
  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <p className="eyebrow">{titulo}</p><p className="text-xs text-text-muted mb-3">{sub}</p>
      <Fila t="Alumnos" v={String(e.alumnos)} />
      <Fila t="Ventas del curso" v={dinero(redondo(e.ventas))} />
      {e.recargo > 0 && <Fila t={`Recargo de tarjeta (paga con tarjeta el ${pctLink}% de los alumnos)`} v={dinero(redondo(e.recargo))} suave />}
      {e.lineas.map((l, i) => <Fila key={i} t={l.concepto} v={'−' + dinero(redondo(l.monto))} suave />)}
      {e.comision > 0 && <Fila t="Comisión del medio de pago" v={'−' + dinero(redondo(e.comision))} suave />}
      <Fila t="Ganancia" v={dinero(redondo(e.utilidad))} fuerte />
      <p className={`text-xs mt-1 ${e.utilidad < 0 ? 'text-red-600' : 'text-text-muted'}`}>
        {e.margen_pct != null ? `Margen ${e.margen_pct.toFixed(0)}%` : 'Sin ventas'}{e.utilidad_por_alumno != null ? ` · ${dinero(redondo(e.utilidad_por_alumno))} por alumno` : ''}
      </p>
    </div>
  )
}

/** Tipo + valor de un concepto (lugar, speaker). */
function SelectorCosto({ valor, onChange, placeholder }: { valor?: Concepto; onChange: (c: Concepto | undefined) => void; placeholder?: string }) {
  const tipo = valor?.tipo || 'fijo'
  return (
    <div className="grid grid-cols-[1fr_110px] gap-2">
      <select className={entrada} value={tipo} onChange={(e) => onChange({ tipo: e.target.value as BaseCosto, valor: valor?.valor || 0 })}>
        {BASES.map((b) => <option key={b} value={b}>{NOMBRE_BASE[b]}</option>)}
      </select>
      <input type="number" step="0.01" min={0} className={entrada} value={valor?.valor || ''} placeholder={placeholder || UNIDAD_BASE[tipo]} title={UNIDAD_BASE[tipo]}
        onChange={(e) => (e.target.value ? onChange({ tipo, valor: Number(e.target.value) }) : onChange(undefined))} />
    </div>
  )
}

export default function TabEconomia({ c, precios, porEtapa, cambiar }: { c: Curso; precios: Precio[]; porEtapa: Record<string, number>; cambiar: (p: Partial<Curso>) => void }) {
  const eco = normalizar((c.contenido as { economia?: Economia })?.economia)
  const set = (p: Partial<Economia>) => {
    const { costo_lugar: _a, ...limpio } = { ...eco, ...p } // el formato antiguo ya no se guarda
    void _a
    cambiar({ contenido: { ...c.contenido, economia: limpio } })
  }
  const meta = (c.meta_negocio || {}) as MetaNegocio
  const setMeta = (p: Partial<MetaNegocio>) => cambiar({ meta_negocio: { ...meta, ...p } })
  const obj = objetivoDe(c.objetivo_negocio)

  const etapas = precios.filter((p) => p.id && p.activo).map((p) => ({ id: p.id, nombre: p.nombre, precio: Number(p.precio), orden: p.orden }))
  const cupo = c.cupo || 0
  const ctx = { sesiones: c.sesiones || 1, horas: Number(c.duracion_horas) || 0, recargo_pct: Number(c.recargo_tarjeta_pct) || 0 }
  const costos = eco.costos
  const setCosto = (i: number, p: Partial<CostoExtra>) => set({ costos: costos.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const mezcla = eco.mezcla && Object.values(eco.mezcla).some((v) => v > 0) ? eco.mezcla : mezclaPorDefecto(etapas, cupo)
  const esperado = escenario(eco, ctx, etapas, mezcla)
  const ultima = etapas[etapas.length - 1]
  const lleno = ultima && cupo ? escenario(eco, ctx, etapas, { [ultima.id]: cupo }) : null
  const real = escenario(eco, ctx, etapas, porEtapa)
  const precioRef = esperado.alumnos ? esperado.ventas / esperado.alumnos : ultima?.precio || 0
  const eq = puntoEquilibrio(eco, ctx, precioRef)
  const pmin = precioMinimoLleno(eco, ctx, cupo)
  const pctLink = eco.pago_link_pct ?? 100
  const sinCosto = esperado.costos === 0
  const vObj = valorObjetivo(esperado.alumnos, meta.conversion_pct || 0, meta.ticket_usd || 0)
  const vObjLleno = lleno ? valorObjetivo(lleno.alumnos, meta.conversion_pct || 0, meta.ticket_usd || 0) : null

  return (
    <div className="grid gap-5 max-w-4xl">
      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-3">
        <h2 className="font-semibold sm:col-span-3">Aforo y medio de pago</h2>
        <Campo label="Aforo del lugar (cupo)" ayuda="aforo"><input type="number" className={entrada} value={c.cupo ?? ''} onChange={(e) => cambiar({ cupo: e.target.value ? Number(e.target.value) : null })} /></Campo>
        <Campo label="Recargo por pagar con tarjeta (%)" ayuda="recargo_tarjeta"><input type="number" step="0.01" min={0} className={entrada} value={c.recargo_tarjeta_pct || ''} onChange={(e) => cambiar({ recargo_tarjeta_pct: Number(e.target.value) || 0 })} placeholder="0" /></Campo>
        <Campo label="Comisión que cobra el medio de pago (%)" ayuda="comision_pasarela"><input type="number" step="0.01" min={0} className={entrada} value={eco.comision_pasarela_pct ?? ''} onChange={(e) => set({ comision_pasarela_pct: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></Campo>
        <Campo label="% de alumnos que pagan por el link (el resto: efectivo o transferencia)"><input type="number" min={0} max={100} className={entrada} value={eco.pago_link_pct ?? ''} onChange={(e) => set({ pago_link_pct: e.target.value ? Number(e.target.value) : undefined })} placeholder="100" /></Campo>
        {etapas.length > 0 && (c.recargo_tarjeta_pct || 0) > 0 && (
          <p className="sm:col-span-2 text-xs text-text-muted self-end">Con el recargo, el link cobra: {etapas.map((x) => `${x.nombre} ${dinero(montoLink(x.precio, c.recargo_tarjeta_pct))}`).join(' · ')}. La landing avisa de este recargo.</p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">Costos del curso <Ayuda termino="costos_curso" /></h2>
        <Campo label="Lugar"><SelectorCosto valor={eco.lugar} onChange={(v) => set({ lugar: v })} placeholder="Ej. 10 si es 10% de las ventas" /></Campo>
        <Campo label="Honorario del speaker"><SelectorCosto valor={typeof eco.speaker === 'object' ? eco.speaker : undefined} onChange={(v) => set({ speaker: v })} /></Campo>
        <div className="sm:col-span-2">
          <p className="text-xs font-medium text-text-muted mb-2">Otros costos (refrigerio, material, publicidad, socios, regalías…)</p>
          <div className="grid gap-2">
            {costos.map((x, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_190px_110px_auto]">
                <input className={entrada} placeholder="Concepto" value={x.concepto} onChange={(e) => setCosto(i, { concepto: e.target.value })} />
                <select className={entrada} value={x.tipo} onChange={(e) => setCosto(i, { tipo: e.target.value as BaseExtra })}>{BASES_EXTRA.map((b) => <option key={b} value={b}>{NOMBRE_BASE[b]}</option>)}</select>
                <input type="number" step="0.01" min={0} className={entrada} placeholder={UNIDAD_BASE[x.tipo]} title={UNIDAD_BASE[x.tipo]} value={x.monto || ''} onChange={(e) => setCosto(i, { monto: Number(e.target.value) })} />
                <button type="button" onClick={() => set({ costos: costos.filter((_, j) => j !== i) })} className="p-2 text-red-500" aria-label="Quitar costo"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => set({ costos: [...costos, { concepto: '', monto: 0, tipo: 'fijo' }] })} className="mt-3 text-sm text-accent inline-flex items-center gap-1"><Plus size={14} /> Agregar costo</button>
          <p className="text-xs text-text-muted mt-3">«% de las ventas» se calcula sobre el precio publicado de cada lugar vendido (sin el recargo de tarjeta). «% de la utilidad» se calcula sobre lo que queda antes de ese costo.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3"><h2 className="font-semibold">Lo que buscas con este curso <Ayuda termino="objetivo_negocio" /></h2><p className="text-xs text-text-muted mt-1">Objetivo: <b>{obj.nombre}</b>. Se elige en la pestaña Datos. Aquí le pones número para saber cuánto vale más allá de las entradas.</p></div>
        <Campo label={obj.conversion_texto}><input type="number" step="0.1" min={0} max={100} className={entrada} value={meta.conversion_pct ?? ''} onChange={(e) => setMeta({ conversion_pct: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></Campo>
        <Campo label={obj.ticket_texto}><input type="number" step="0.01" min={0} className={entrada} value={meta.ticket_usd ?? ''} onChange={(e) => setMeta({ ticket_usd: e.target.value ? Number(e.target.value) : undefined })} placeholder="0" /></Campo>
        <Campo label={`Meta (${obj.meta_unidad})`}><input type="number" min={0} className={entrada} value={meta.meta_valor ?? ''} onChange={(e) => setMeta({ meta_valor: e.target.value ? Number(e.target.value) : undefined })} placeholder="Opcional" /></Campo>
        {(meta.conversion_pct || 0) > 0 && (meta.ticket_usd || 0) > 0 && (
          <p className="sm:col-span-3 text-sm">Con tu proyección ({esperado.alumnos} alumnos) se esperan <b>{vObj.unidades.toFixed(1)}</b> {obj.meta_unidad} por <b>{dinero(redondo(vObj.valor))}</b>
            {vObjLleno && cupo ? <> · con sala llena: <b>{vObjLleno.unidades.toFixed(1)}</b> por <b>{dinero(redondo(vObjLleno.valor))}</b></> : null}.
            {' '}Retorno total esperado (curso + objetivo): <b>{dinero(redondo(esperado.utilidad + vObj.valor))}</b>.</p>
        )}
      </div>

      <Lecturas items={lecturasEconomiaCurso({
        sinCosto, cupo, equilibrio: eq, etapas: etapas.map((x) => ({ nombre: x.nombre, precio: x.precio })), precioMinLleno: pmin,
        recargoPct: Number(c.recargo_tarjeta_pct) || 0, comisionPct: Number(eco.comision_pasarela_pct) || 0,
        alumnosEsperados: esperado.alumnos, conversionPct: meta.conversion_pct || 0, metaValor: meta.meta_valor || 0, unidadMeta: obj.meta_unidad,
        utilidadEsperada: esperado.utilidad, valorObjetivo: vObj.valor,
      })} />
      {lleno && cupo > 0 && esperado.alumnos === lleno.alumnos && esperado.utilidad !== lleno.utilidad && <p className="rounded-lg border border-border bg-surface-alt px-4 py-3 text-sm text-text-muted">¿Por qué la proyección y la sala llena dejan distinto con los mismos {cupo} alumnos? Porque en tu proyección parte de la sala paga el precio de lanzamiento o de preventa (más barato), y en «sala llena» todos pagan el precio normal. La diferencia de {dinero(redondo(lleno.utilidad - esperado.utilidad))} es lo que cuesta vender barato.</p>}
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
        <Tarjeta titulo="Tu proyección" sub={`Tu mezcla de etapas: ${etapas.filter((x) => (mezcla[x.id] || 0) > 0).map((x) => `${mezcla[x.id]} a ${dinero(x.precio)}`).join(' · ') || 'sin alumnos esperados'}`} e={esperado} pctLink={pctLink} />
        {lleno && ultima && <Tarjeta titulo="Sala llena al precio normal" sub={`${cupo} alumnos a ${dinero(ultima.precio)}: lo máximo que puede dejar`} e={lleno} pctLink={pctLink} />}
        <Tarjeta titulo="Lo vendido hoy" sub={real.alumnos ? `Pagos confirmados: ${etapas.filter((x) => (porEtapa[x.id] || 0) > 0).map((x) => `${porEtapa[x.id]} a ${dinero(x.precio)}`).join(' · ')}` : 'Aún sin ventas: solo se ven los costos fijos ya comprometidos'} e={real} pctLink={pctLink} />
      </div>

      <div className="bg-white rounded-xl border border-border p-5 grid gap-2 text-sm">
        <h2 className="font-semibold mb-1">Para decidir <Ayuda termino="punto_equilibrio" /></h2>
        <p>
          {eq == null
            ? 'Con este precio no se cubren los costos: sube el precio o baja los costos.'
            : <>Necesitas vender <b>{eq}</b> lugar{eq === 1 ? '' : 'es'} para no perder{cupo ? <> ({Math.round((eq / cupo) * 100)}% del aforo de {cupo})</> : ''}.{cupo > 0 && eq > cupo ? <span className="text-red-600"> Es más que el aforo: con este lugar no se puede ganar a este precio.</span> : ''}</>}
        </p>
        {pmin != null && !sinCosto && <p>Llenando la sala, el precio mínimo por persona para cubrir todo es <b>{dinero(redondo(pmin))}</b>.</p>}
        <p className="text-xs text-text-muted">Todo sale de lo que cargaste aquí y de las ventas confirmadas. Margen <Ayuda termino="margen_curso" /></p>
      </div>
      <Campo label="Notas (solo dirección)"><textarea rows={2} className={entrada} value={eco.notas || ''} onChange={(e) => set({ notas: e.target.value })} placeholder="Ej. el lugar pide anticipo del 50%; el speaker cobra por hora…" /></Campo>
    </div>
  )
}
