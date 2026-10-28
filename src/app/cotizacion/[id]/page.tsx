'use client'

// Cotización formal (propuesta económica) de un lead. Se guarda completa en `cotizaciones` (SQL 072): opciones con
// sus ítems y el origen de cada precio, alcance, condiciones, hitos de pago y notas internas. La forma y las cuentas
// viven en lib/cotizacion.ts; el PDF en lib/cotizacion-pdf.ts.
// Guardar NO cambia la etapa del lead. Solo «Marcar como enviada» lo pasa a «Cotizado» (y activa su seguimiento).
import { use, useState, useEffect, useMemo, Suspense } from 'react'
import { Lead, SERVICE_LABELS } from '@/types'
import { fetchLead, fetchCotizaciones, guardarCotizacion, marcarCotizacionEnviada, fetchCatalogo321 } from '@/lib/api'
import { ArrowLeft, Plus, Trash2, Save, Loader2, Download, MessageSquare, Package, Calculator, Send, Copy, Star, AlertTriangle, BookOpen, X } from 'lucide-react'
import { CatalogSearch } from '@/components/CatalogSearch'
import { CAECalculator } from '@/components/CAECalculator'
import Ayuda from '@/components/Ayuda'
import { Lecturas } from '@/components/Lecturas'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toast } from '@/lib/toast'
import {
  ESTADOS_COTIZACION, IVA_RATE, cotizacionNueva, generarNumero, nuevoId, nuevoItem, opcionRecomendada, pendientesDe, totalesOpcion, usd,
  type Cotizacion, type ItemCotizacion, type OpcionCotizacion,
} from '@/lib/cotizacion'
import { descargarCotizacionPDF } from '@/lib/cotizacion-pdf'
import { lecturasCotizacion } from '@/lib/lecturas-cotizacion'

function normalizePhoneForWhatsApp(phone: string): string {
  let cleaned = phone.replace(/[\s\-\(\)\+]/g, '')
  if (cleaned.startsWith('0') && cleaned.length === 10) cleaned = '593' + cleaned.substring(1)
  if (cleaned.startsWith('593')) return cleaned
  if (cleaned.length === 9 && cleaned.startsWith('9')) return '593' + cleaned
  return cleaned
}

const inputClass = 'w-full px-2 py-1.5 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:bg-surface-alt/40'

export default function CotizacionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <Suspense fallback={null}><Editor id={id} /></Suspense>
}

function Editor({ id }: { id: string }) {
  const elegida = useSearchParams().get('c')
  const [lead, setLead] = useState<Lead | null>(null)
  const [cot, setCot] = useState<Cotizacion | null>(null)
  const [historial, setHistorial] = useState<Cotizacion[]>([])
  const [faltaMigracion, setFaltaMigracion] = useState(false)
  const [activa, setActiva] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sucio, setSucio] = useState(false)
  const [showCatalog, setShowCatalog] = useState(false)
  const [showCatalogo321, setShowCatalogo321] = useState(false)
  const [showCAE, setShowCAE] = useState(false)

  useEffect(() => {
    Promise.all([fetchLead(id), fetchCotizaciones(id).catch(() => ({ cotizaciones: [] as Cotizacion[], falta_migracion: true }))])
      .then(([{ lead }, r]) => {
        setLead(lead)
        setHistorial(r.cotizaciones)
        setFaltaMigracion(!!r.falta_migracion)
        const base = r.cotizaciones.find((c) => c.id === elegida) || r.cotizaciones[0]
        setCot(base || cotizacionNueva(id))
      })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  }, [id, elegida])

  const pendientes = useMemo(() => (cot ? pendientesDe(cot) : []), [cot])
  const lecturas = useMemo(() => (cot && lead ? lecturasCotizacion(cot, lead) : []), [cot, lead])

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin text-accent" size={32} /></div>
  if (!lead || !cot) return <div className="flex items-center justify-center h-96"><p className="text-text-muted">Lead no encontrado</p></div>

  const editable = cot.estado === 'borrador'
  const opcion = cot.opciones[Math.min(activa, cot.opciones.length - 1)]
  const tot = totalesOpcion(opcion, cot)

  const cambiar = (p: Partial<Cotizacion>) => { setCot((c) => (c ? { ...c, ...p } : c)); setSucio(true) }
  const cambiarOpcion = (p: Partial<OpcionCotizacion>) => cambiar({ opciones: cot.opciones.map((o) => (o.id === opcion.id ? { ...o, ...p } : o)) })
  const cambiarItem = (itemId: string, p: Partial<ItemCotizacion>) => cambiarOpcion({ items: opcion.items.map((i) => (i.id === itemId ? { ...i, ...p } : i)) })
  const agregarItems = (nuevos: ItemCotizacion[]) => cambiarOpcion({ items: [...opcion.items.filter((i) => i.concepto || i.precio_unitario), ...nuevos] })

  const handleCatalogSelect = (r: { descripcion: string; unidad: string; categoria: string; costo_directo: number; codigo: string; precio_desde: number; precio_hasta: number }) => {
    const precio = r.precio_desde > 0 ? r.precio_desde : r.costo_directo
    agregarItems([{
      id: nuevoId(), concepto: r.descripcion, descripcion: `${r.categoria} · ${r.unidad}`, cantidad: 1, precio_unitario: precio,
      origen: r.precio_desde > 0 ? `Rubro ${r.codigo} · precio desde` : `CAMICON · rubro ${r.codigo} · costo directo por ${r.unidad} (sin utilidad ni indirectos)`,
    }])
    setShowCatalog(false)
  }
  const handleCAEItems = (fees: { concepto: string; descripcion: string; precio: number }[]) =>
    agregarItems(fees.map((f) => ({ id: nuevoId(), concepto: f.concepto, descripcion: f.descripcion, cantidad: 1, precio_unitario: f.precio, origen: 'Aranceles CAE (calculadora)' })))

  const guardar = async () => {
    setSaving(true)
    try {
      const g = await guardarCotizacion(id, cot)
      setCot(g); setSucio(false)
      setHistorial((h) => [g, ...h.filter((x) => x.id !== g.id)])
      toast.success('Borrador guardado. El lead no cambió de etapa.')
      return g
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar')
      return null
    } finally { setSaving(false) }
  }

  const pdf = async () => {
    if (pendientes.length && !confirm(`Quedan ${pendientes.length} puntos por confirmar y el PDF los mostrará tal cual. ¿Descargar igual para revisarlo?`)) return
    await descargarCotizacionPDF(cot, lead)
  }

  const whatsapp = () => {
    if (!lead.telefono) return
    const msg = encodeURIComponent(`Hola ${lead.nombre.split(' ')[0]}, te comparto la propuesta ${cot.numero} para tu proyecto. Te adjunto el PDF con las opciones. ¿La revisamos juntos en una llamada corta?`)
    window.open(`https://wa.me/${normalizePhoneForWhatsApp(lead.telefono)}?text=${msg}`, '_blank')
  }

  const enviar = async () => {
    const g = sucio || !cot.id ? await guardar() : cot
    if (!g?.id) return
    if (!confirm('¿Ya le mandaste esta cotización al cliente? Al marcarla enviada, el lead pasa a «Cotizado», arranca su seguimiento de cotización y la propuesta queda cerrada.')) return
    try {
      let r
      try { r = await marcarCotizacionEnviada(id, g.id) } catch (e) {
        const msg = e instanceof Error ? e.message : ''
        if (!/por confirmar/.test(msg) || !confirm(`${msg}. ¿Marcarla enviada igual?`)) throw e
        r = await marcarCotizacionEnviada(id, g.id, true)
      }
      setCot(r.cotizacion); setLead(r.lead)
      setHistorial((h) => h.map((x) => (x.id === r.cotizacion.id ? r.cotizacion : x)))
      toast.success('Marcada como enviada. El lead está en «Cotizado».')
    } catch (e) { if (e instanceof Error && e.message) toast.error(e.message) }
  }

  const duplicar = () => {
    const { id: _id, created_at, updated_at, enviada_at, creado_por, ...resto } = cot
    void _id; void created_at; void updated_at; void enviada_at; void creado_por
    setCot({ ...resto, numero: generarNumero(), fecha: new Date().toISOString().slice(0, 10), estado: 'borrador' })
    setSucio(true)
    toast.success('Copia lista: es un borrador nuevo. Guárdalo para conservarlo.')
  }

  const agregarOpcion = () => {
    cambiar({ opciones: [...cot.opciones, { id: nuevoId(), nombre: `Opción ${cot.opciones.length + 1}`, resumen: '', recomendada: false, items: [nuevoItem()] }] })
    setActiva(cot.opciones.length)
  }
  const quitarOpcion = () => {
    if (cot.opciones.length < 2 || !confirm(`¿Quitar «${opcion.nombre}»?`)) return
    const resto = cot.opciones.filter((o) => o.id !== opcion.id)
    if (!resto.some((o) => o.recomendada)) resto[0] = { ...resto[0], recomendada: true }
    cambiar({ opciones: resto }); setActiva(0)
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <Link href={`/leads/${id}`} className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"><ArrowLeft size={16} /> Volver al lead</Link>
          <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${editable ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
            {ESTADOS_COTIZACION[cot.estado]}{cot.enviada_at ? ` · ${new Date(cot.enviada_at).toLocaleDateString('es-EC')}` : ''}
          </span>
          <Ayuda termino="cotizacion_estado" />
          {sucio && <span className="text-xs text-amber-700">Cambios sin guardar</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable ? (
            <button onClick={guardar} disabled={saving || faltaMigracion} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar borrador
            </button>
          ) : (
            <button onClick={duplicar} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-surface-alt text-text rounded-lg hover:bg-accent hover:text-white"><Copy size={14} /> Duplicar para cambiarla</button>
          )}
          <button onClick={pdf} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90"><Download size={14} /> Descargar PDF</button>
          {lead.telefono && (
            <button onClick={whatsapp} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-green-50 text-green-700 rounded-lg hover:bg-green-100"><MessageSquare size={14} /> Abrir WhatsApp</button>
          )}
          {editable && (
            <button onClick={enviar} disabled={saving || faltaMigracion} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-900 disabled:opacity-50"><Send size={14} /> Marcar como enviada</button>
          )}
        </div>
      </div>

      {faltaMigracion && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Las cotizaciones todavía no se pueden guardar: falta pegar en Supabase el archivo <b>sql/072_cotizaciones.sql</b>. Puedes armarla y descargar el PDF, pero se pierde al cerrar.
        </div>
      )}

      <Lecturas items={lecturas} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <fieldset disabled={!editable} className="bg-white rounded-xl p-6 border border-border min-w-0">
            <h2 className="font-bold text-lg mb-4">Datos de la propuesta</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="text-xs text-text-muted">Nº de cotización<input value={cot.numero} onChange={(e) => cambiar({ numero: e.target.value })} className={`${inputClass} mt-1`} /></label>
              <label className="text-xs text-text-muted">Fecha<input type="date" value={cot.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} className={`${inputClass} mt-1`} /></label>
              <label className="text-xs text-text-muted">Vigencia (días)<input type="number" min={1} value={cot.validez_dias} onChange={(e) => cambiar({ validez_dias: Number(e.target.value) })} className={`${inputClass} mt-1`} /></label>
              <label className="text-xs text-text-muted sm:col-span-3">Título del proyecto (sale en el PDF)<input value={cot.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} placeholder={SERVICE_LABELS[lead.service_type]} className={`${inputClass} mt-1`} /></label>
            </div>
          </fieldset>

          <div className="bg-white rounded-xl p-6 border border-border">
            <div className="flex flex-wrap items-center gap-2 mb-4 border-b border-border">
              {cot.opciones.map((o, n) => (
                <button key={o.id} type="button" onClick={() => setActiva(n)}
                  className={`px-3 py-2 text-sm -mb-px border-b-2 ${n === activa ? 'border-accent text-accent font-semibold' : 'border-transparent text-text-muted hover:text-text'}`}>
                  {o.recomendada && <Star size={12} className="inline mr-1 -mt-0.5 fill-current" />}{o.nombre || `Opción ${n + 1}`} · {usd(totalesOpcion(o, cot).total)}
                </button>
              ))}
              {editable && <button type="button" onClick={agregarOpcion} className="px-2 py-1 text-xs text-accent hover:underline inline-flex items-center gap-1"><Plus size={12} /> Opción</button>}
              <Ayuda termino="cotizacion_opciones" />
            </div>
            <fieldset disabled={!editable} className="min-w-0">

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <label className="text-xs text-text-muted sm:col-span-2">Nombre de la opción<input value={opcion.nombre} onChange={(e) => cambiarOpcion({ nombre: e.target.value })} className={`${inputClass} mt-1`} /></label>
              <div className="flex items-end gap-3">
                <label className="flex items-center gap-2 text-xs text-text-muted pb-2">
                  <input type="radio" checked={opcion.recomendada} onChange={() => cambiar({ opciones: cot.opciones.map((o) => ({ ...o, recomendada: o.id === opcion.id })) })} /> Recomendada
                </label>
                {editable && cot.opciones.length > 1 && <button type="button" onClick={quitarOpcion} className="pb-2 text-xs text-red-500 hover:underline">Quitar opción</button>}
              </div>
              <label className="text-xs text-text-muted sm:col-span-3">Qué es esta opción (para el cliente)<textarea rows={2} value={opcion.resumen} onChange={(e) => cambiarOpcion({ resumen: e.target.value })} className={`${inputClass} mt-1 resize-y`} /></label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-semibold">Ítems</h3>
              {editable && (
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setShowCatalogo321(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:bg-accent/90"><BookOpen size={12} /> Catálogo 321</button>
                  <button type="button" onClick={() => setShowCatalog(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"><Package size={12} /> Rubros CAMICON</button>
                  <button type="button" onClick={() => setShowCAE(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-purple-600 text-white rounded-lg hover:bg-purple-700"><Calculator size={12} /> Aranceles CAE</button>
                  <button type="button" onClick={() => cambiarOpcion({ items: [...opcion.items, nuevoItem()] })} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-surface-alt text-text rounded-lg hover:bg-border"><Plus size={12} /> Ítem manual</button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {opcion.items.map((item, idx) => (
                <div key={item.id} className={`p-4 border rounded-lg ${item.por_confirmar ? 'border-amber-300 bg-amber-50/50' : 'border-border bg-surface-alt/30'}`}>
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-xs font-medium text-text-muted">Ítem {idx + 1}</span>
                    {editable && opcion.items.length > 1 && (
                      <button type="button" onClick={() => cambiarOpcion({ items: opcion.items.filter((i) => i.id !== item.id) })} className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded"><Trash2 size={14} /></button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <label className="text-xs text-text-muted">Concepto<input value={item.concepto} onChange={(e) => cambiarItem(item.id, { concepto: e.target.value })} className={`${inputClass} mt-1`} /></label>
                    <label className="text-xs text-text-muted">Descripción<textarea rows={2} value={item.descripcion} onChange={(e) => cambiarItem(item.id, { descripcion: e.target.value })} className={`${inputClass} mt-1 resize-y`} /></label>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    <label className="text-xs text-text-muted">Cantidad<input type="number" min="0" step="any" value={item.cantidad} onChange={(e) => cambiarItem(item.id, { cantidad: Number(e.target.value) })} className={`${inputClass} mt-1`} /></label>
                    <label className="text-xs text-text-muted">Precio unitario<input type="number" min="0" step="0.01" value={item.precio_unitario || ''} onChange={(e) => cambiarItem(item.id, { precio_unitario: Number(e.target.value) })} placeholder="$0.00" className={`${inputClass} mt-1`} /></label>
                    <div className="text-xs text-text-muted">Total<div className="mt-1 px-2 py-1.5 text-sm bg-surface-alt rounded-lg font-medium text-text">{usd(item.cantidad * item.precio_unitario)}</div></div>
                  </div>
                  <label className="text-xs text-text-muted flex items-center gap-1">Origen del precio (interno) <Ayuda termino="origen_precio" /></label>
                  <textarea rows={2} value={item.origen || ''} onChange={(e) => cambiarItem(item.id, { origen: e.target.value })} placeholder="Catálogo 321 · producto… / CAMICON · rubro… / cuenta" className={`${inputClass} mt-1 text-xs resize-y`} />
                  {item.por_confirmar !== undefined && (
                    <div className="mt-2 flex items-start gap-2">
                      <AlertTriangle size={14} className="text-amber-600 mt-1.5 shrink-0" />
                      <textarea rows={2} value={item.por_confirmar} onChange={(e) => cambiarItem(item.id, { por_confirmar: e.target.value })} className={`${inputClass} text-xs resize-y`} />
                      {editable && <button type="button" onClick={() => cambiarItem(item.id, { por_confirmar: undefined })} className="text-xs text-emerald-700 hover:underline whitespace-nowrap mt-1.5">Ya está confirmado</button>}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-border flex flex-col items-end gap-1.5 text-sm">
              <div className="flex gap-8"><span className="text-text-muted">{cot.iva_modo === 'incluido' ? 'Subtotal sin IVA' : 'Subtotal'}</span><span className="w-32 text-right">{usd(tot.subtotal)}</span></div>
              <div className="flex gap-8"><span className="text-text-muted">IVA {Math.round(IVA_RATE * 100)} %{cot.iva_modo === 'incluido' ? ' (incluido)' : ''}</span><span className="w-32 text-right">{usd(tot.iva)}</span></div>
              <div className="flex gap-8 text-lg pt-2 border-t border-border"><span className="font-bold">Total</span><span className="font-bold w-32 text-right text-accent">{usd(tot.total)}</span></div>
              {tot.tarjeta != null && <div className="flex gap-8"><span className="text-text-muted">{`Con tarjeta de crédito (+${Number(cot.costo_tarjeta_pct)} %)`}</span><span className="w-32 text-right font-semibold">{usd(tot.tarjeta)}</span></div>}
            </div>
            </fieldset>
          </div>

          <fieldset disabled={!editable} className="bg-white rounded-xl p-6 border border-border min-w-0">
            <h2 className="font-bold text-lg mb-4">Precio y forma de pago</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              <label className="text-xs text-text-muted"><span className="flex items-center gap-1">IVA <Ayuda termino="iva_modo" /></span>
                <select value={cot.iva_modo} onChange={(e) => cambiar({ iva_modo: e.target.value as 'incluido' | 'adicional' })} className={`${inputClass} mt-1`}>
                  <option value="incluido">Incluido en los precios</option>
                  <option value="adicional">Se suma a los precios</option>
                </select>
              </label>
              <label className="text-xs text-text-muted"><span className="flex items-center gap-1">Costo del cobro con tarjeta (%) <Ayuda termino="costo_tarjeta_cotizacion" /></span>
                <input type="number" min={0} max={50} step="0.01" value={cot.costo_tarjeta_pct ?? ''} onChange={(e) => cambiar({ costo_tarjeta_pct: e.target.value ? Number(e.target.value) : null })} placeholder="Sin fijar" className={`${inputClass} mt-1`} />
              </label>
            </div>
            <div className="flex items-center gap-1 mb-2"><h3 className="font-semibold text-sm">Hitos de pago</h3><Ayuda termino="hitos_pago" /></div>
            <div className="space-y-2">
              {cot.hitos.map((h, n) => (
                <div key={n} className="grid grid-cols-[1fr_90px_110px_28px] gap-2 items-center">
                  <input value={h.nombre} onChange={(e) => cambiar({ hitos: cot.hitos.map((x, k) => (k === n ? { ...x, nombre: e.target.value } : x)) })} className={inputClass} />
                  <input type="number" min={0} max={100} value={h.pct} onChange={(e) => cambiar({ hitos: cot.hitos.map((x, k) => (k === n ? { ...x, pct: Number(e.target.value) } : x)) })} className={inputClass} />
                  <span className="text-sm text-right">{usd(tot.hitos[n]?.monto || 0)}</span>
                  {editable ? <button type="button" onClick={() => cambiar({ hitos: cot.hitos.filter((_, k) => k !== n) })} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button> : <span />}
                </div>
              ))}
              {editable && <button type="button" onClick={() => cambiar({ hitos: [...cot.hitos, { nombre: '', pct: 0 }] })} className="text-xs text-accent hover:underline inline-flex items-center gap-1"><Plus size={12} /> Hito</button>}
              <p className="text-xs text-text-muted">Montos calculados sobre la opción que estás viendo ({opcion.nombre}). En el PDF salen para cada opción.</p>
            </div>
          </fieldset>

          <fieldset disabled={!editable} className="bg-white rounded-xl p-6 border border-border min-w-0">
            <h2 className="font-bold text-lg mb-1">Alcance y condiciones</h2>
            <p className="text-xs text-text-muted mb-4">Cada bloque sale en el PDF con su título. Lo que todavía no esté decidido, márcalo «[A CONFIRMAR POR BYRON]» y aparecerá en la lista de pendientes.</p>
            <div className="space-y-4">
              {cot.secciones.map((s, n) => (
                <div key={n} className="border border-border rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <input value={s.titulo} onChange={(e) => cambiar({ secciones: cot.secciones.map((x, k) => (k === n ? { ...x, titulo: e.target.value } : x)) })} className={`${inputClass} font-semibold`} />
                    {editable && <button type="button" onClick={() => cambiar({ secciones: cot.secciones.filter((_, k) => k !== n) })} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button>}
                  </div>
                  <textarea rows={Math.min(14, Math.max(3, s.texto.split('\n').length + 1))} value={s.texto} onChange={(e) => cambiar({ secciones: cot.secciones.map((x, k) => (k === n ? { ...x, texto: e.target.value } : x)) })} className={`${inputClass} resize-y`} />
                </div>
              ))}
              {editable && <button type="button" onClick={() => cambiar({ secciones: [...cot.secciones, { titulo: 'Nueva sección', texto: '' }] })} className="text-xs text-accent hover:underline inline-flex items-center gap-1"><Plus size={12} /> Sección</button>}
            </div>
          </fieldset>

          <fieldset disabled={!editable} className="bg-white rounded-xl p-6 border border-border min-w-0">
            <h2 className="font-bold text-lg mb-3 flex items-center gap-1">Notas internas <Ayuda termino="notas_internas_cotizacion" /></h2>
            <textarea rows={8} value={cot.notas_internas} onChange={(e) => cambiar({ notas_internas: e.target.value })} className={`${inputClass} resize-y text-xs`} />
          </fieldset>
        </div>

        <div className="space-y-4">
          <div className={`rounded-xl p-5 border ${pendientes.length ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
            <h3 className={`font-semibold mb-2 flex items-center gap-1 ${pendientes.length ? 'text-amber-900' : 'text-emerald-900'}`}>
              {pendientes.length ? `${pendientes.length} por confirmar antes de enviar` : 'Lista para enviar'} <Ayuda termino="cotizacion_pendientes" lado="izquierda" />
            </h3>
            {pendientes.length > 0 && (
              <ul className="space-y-2 text-xs text-amber-900">
                {pendientes.map((p, n) => <li key={n}><b>{p.donde}:</b> {p.texto}</li>)}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl p-5 border border-border">
            <h3 className="font-semibold mb-3">Cliente</h3>
            <div className="space-y-2 text-sm">
              <p className="font-medium">{lead.nombre}</p>
              {lead.cedula_ruc && <p className="text-text-muted">CI/RUC: {lead.cedula_ruc}</p>}
              {lead.telefono && <p className="text-text-muted">{lead.telefono}</p>}
              {lead.email && <p className="text-text-muted">{lead.email}</p>}
              {Number(lead.presupuesto_estimado) > 0 && <p>Presupuesto que dijo: <b>{usd(Number(lead.presupuesto_estimado))}</b></p>}
              {lead.ubicacion_proyecto && <p className="text-text-muted">{lead.ubicacion_proyecto}</p>}
              {lead.metros_cuadrados && <p className="text-text-muted">{lead.metros_cuadrados} m²</p>}
            </div>
          </div>

          <div className="bg-accent/5 rounded-xl p-5 border border-accent/20">
            <h3 className="font-semibold mb-2 text-accent">Resumen por opción</h3>
            <div className="space-y-3 text-sm">
              {cot.opciones.map((o) => {
                const t = totalesOpcion(o, cot)
                return (
                  <div key={o.id} className="flex justify-between gap-2">
                    <span>{o.recomendada && <Star size={11} className="inline mr-1 -mt-0.5 text-accent fill-current" />}{o.nombre}</span>
                    <span className="text-right"><b>{usd(t.total)}</b>{t.tarjeta != null && <span className="block text-xs text-text-muted">tarjeta {usd(t.tarjeta)}</span>}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {historial.length > 1 && (
            <div className="bg-white rounded-xl p-5 border border-border">
              <h3 className="font-semibold mb-2">Versiones</h3>
              <ul className="space-y-1 text-sm">
                {historial.map((h) => (
                  <li key={h.id}>
                    <Link href={`/cotizacion/${id}?c=${h.id}`} className={`hover:underline ${h.id === cot.id ? 'font-semibold text-accent' : ''}`}>
                      {h.numero} · {ESTADOS_COTIZACION[h.estado]} · {usd(Number(h.monto_referencia) || 0)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {showCatalog && <CatalogSearch onSelect={handleCatalogSelect} onClose={() => setShowCatalog(false)} />}
      {showCAE && (
        <CAECalculator onClose={() => setShowCAE(false)} onAddToQuote={handleCAEItems}
          defaultM2={lead.metros_cuadrados || undefined} defaultCost={lead.presupuesto_estimado || undefined} />
      )}
      {showCatalogo321 && <SelectorCatalogo321 onClose={() => setShowCatalogo321(false)} onSelect={(i) => { agregarItems([i]); setShowCatalogo321(false) }} />}
    </>
  )
}

/** Productos del Catálogo 321 (la única fuente de precios de venta). Si el producto tiene niveles, cada nivel es una opción. */
function SelectorCatalogo321({ onClose, onSelect }: { onClose: () => void; onSelect: (i: ItemCotizacion) => void }) {
  const [productos, setProductos] = useState<any[] | null>(null)
  const [q, setQ] = useState('')
  useEffect(() => { fetchCatalogo321().then(setProductos).catch(() => setProductos([])) }, [])
  const filas = (productos || []).filter((p) => p.activo !== false).flatMap((p) => {
    const niveles = Object.entries((p.especificaciones?.niveles || {}) as Record<string, number>).filter(([, v]) => Number(v) > 0)
    const base = { p, incluye: p.especificaciones?.incluye || p.descripcion_corta || '' }
    if (niveles.length) return niveles.map(([n, v]) => ({ ...base, nivel: n, precio: Number(v) }))
    const precio = Number(p.precio) || Number(p.especificaciones?.precio_cerrado) || Number(p.precio_desde) || 0
    return [{ ...base, nivel: p.precio ? '' : p.precio_desde ? 'desde' : '', precio }]
  }).filter((f) => !q || `${f.p.nombre} ${f.p.categoria}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 p-4 border-b border-border">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en el Catálogo 321…" className={inputClass} />
          <button onClick={onClose} className="p-1 text-text-muted hover:text-text"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto p-2">
          {!productos && <div className="p-6 text-center"><Loader2 className="animate-spin inline text-accent" /></div>}
          {filas.map((f, n) => (
            <button key={n} type="button" disabled={!(f.precio > 0)}
              onClick={() => onSelect({
                id: nuevoId(), concepto: f.p.nombre + (f.nivel && f.nivel !== 'desde' ? ` · nivel ${f.nivel}` : ''), descripcion: f.p.descripcion_corta || '',
                cantidad: 1, precio_unitario: f.precio,
                origen: `Catálogo 321 · ${f.p.nombre}${f.nivel ? ` · ${f.nivel === 'desde' ? 'precio desde' : `nivel ${f.nivel}`}` : ' · precio'} $${f.precio.toLocaleString('en-US')}${f.p.precio_fuente ? ` · ${f.p.precio_fuente}` : ''}`,
              })}
              className="w-full text-left p-3 rounded-lg hover:bg-surface-alt disabled:opacity-40 flex justify-between gap-3">
              <span><span className="text-sm font-medium">{f.p.nombre}{f.nivel ? <span className="text-text-muted font-normal"> · {f.nivel}</span> : null}</span><span className="block text-xs text-text-muted">{f.p.categoria}</span></span>
              <span className="text-sm font-semibold whitespace-nowrap">{f.precio > 0 ? usd(f.precio) : 'Sin precio'}</span>
            </button>
          ))}
          {productos && !filas.length && <p className="p-6 text-center text-sm text-text-muted">Sin resultados.</p>}
        </div>
      </div>
    </div>
  )
}
