'use client'

import { use, useState, useEffect, useRef } from 'react'
import { Lead, SERVICE_LABELS } from '@/types'
import { fetchLead, patchLead } from '@/lib/api'
import { ArrowLeft, Plus, Trash2, Printer, Save, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface LineItem {
  id: string
  concepto: string
  descripcion: string
  cantidad: number
  precio_unitario: number
}

const IVA_RATE = 0.15

function generateCotNum() {
  const now = new Date()
  const dateStr = format(now, 'yyyyMMdd')
  const rand = Math.floor(Math.random() * 900 + 100)
  return `COT-${dateStr}-${rand}`
}

function newItem(): LineItem {
  return {
    id: crypto.randomUUID(),
    concepto: '',
    descripcion: '',
    cantidad: 1,
    precio_unitario: 0,
  }
}

export default function CotizacionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [cotNum, setCotNum] = useState('')
  const [cotFecha, setCotFecha] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [validezDias, setValidezDias] = useState(15)
  const [items, setItems] = useState<LineItem[]>([newItem()])
  const [observaciones, setObservaciones] = useState(
    '• Los precios incluyen materiales y mano de obra.\n• Plazo de ejecución sujeto a condiciones climáticas.\n• Forma de pago: 60% anticipo, 30% avance de obra, 10% entrega.\n• Cotización válida por el período indicado.'
  )
  const [showPreview, setShowPreview] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchLead(id).then(({ lead }) => {
      setLead(lead)
      setCotNum(lead.cotizacion_numero || generateCotNum())
      if (lead.cotizacion_fecha) setCotFecha(lead.cotizacion_fecha)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-text-muted">Lead no encontrado</p>
      </div>
    )
  }

  const updateItem = (itemId: string, field: keyof LineItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
    )
  }

  const removeItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId))
  }

  const subtotal = items.reduce((sum, item) => sum + item.cantidad * item.precio_unitario, 0)
  const iva = subtotal * IVA_RATE
  const total = subtotal + iva

  const handleSave = async () => {
    setSaving(true)
    try {
      await patchLead(id, {
        cotizacion_numero: cotNum,
        cotizacion_monto: total,
        cotizacion_fecha: cotFecha,
        stage: 'cotizado',
      } as any)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    setShowPreview(true)
    setTimeout(() => window.print(), 300)
  }

  const inputClass = 'w-full px-2 py-1.5 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30'

  return (
    <>
      {/* Editor - hidden when printing */}
      <div className="print:hidden">
        <div className="flex items-center justify-between mb-6">
          <Link href={`/leads/${id}`} className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text">
            <ArrowLeft size={16} /> Volver al lead
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {saved ? '¡Guardado!' : 'Guardar'}
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
            >
              <Printer size={14} /> Imprimir / PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header info */}
            <div className="bg-white rounded-xl p-6 border border-border">
              <h2 className="font-bold text-lg mb-4">Datos de Cotización</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Nº Cotización</label>
                  <input value={cotNum} onChange={(e) => setCotNum(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Fecha</label>
                  <input type="date" value={cotFecha} onChange={(e) => setCotFecha(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className="text-xs text-text-muted mb-1 block">Validez (días)</label>
                  <input type="number" value={validezDias} onChange={(e) => setValidezDias(Number(e.target.value))} className={inputClass} />
                </div>
              </div>
            </div>

            {/* Line items */}
            <div className="bg-white rounded-xl p-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-lg">Ítems</h2>
                <button
                  onClick={() => setItems((prev) => [...prev, newItem()])}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
                >
                  <Plus size={12} /> Agregar ítem
                </button>
              </div>

              <div className="space-y-4">
                {items.map((item, idx) => (
                  <div key={item.id} className="p-4 border border-border rounded-lg bg-surface-alt/30">
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-xs font-medium text-text-muted">Ítem {idx + 1}</span>
                      {items.length > 1 && (
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">Concepto</label>
                        <input
                          value={item.concepto}
                          onChange={(e) => updateItem(item.id, 'concepto', e.target.value)}
                          placeholder="Ej: Construcción de vivienda"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">Descripción</label>
                        <input
                          value={item.descripcion}
                          onChange={(e) => updateItem(item.id, 'descripcion', e.target.value)}
                          placeholder="Detalles adicionales..."
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">Cantidad</label>
                        <input
                          type="number"
                          min="1"
                          value={item.cantidad}
                          onChange={(e) => updateItem(item.id, 'cantidad', Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">Precio Unitario</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.precio_unitario || ''}
                          onChange={(e) => updateItem(item.id, 'precio_unitario', Number(e.target.value))}
                          placeholder="$0.00"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-text-muted mb-1 block">Total</label>
                        <div className="px-2 py-1.5 text-sm bg-surface-alt rounded-lg font-medium">
                          ${(item.cantidad * item.precio_unitario).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="mt-6 pt-4 border-t border-border">
                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-8 text-sm">
                    <span className="text-text-muted">Subtotal</span>
                    <span className="font-medium w-28 text-right">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center gap-8 text-sm">
                    <span className="text-text-muted">IVA 15%</span>
                    <span className="font-medium w-28 text-right">${iva.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center gap-8 text-lg pt-2 border-t border-border">
                    <span className="font-bold">TOTAL</span>
                    <span className="font-bold w-28 text-right text-accent">${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Observaciones */}
            <div className="bg-white rounded-xl p-6 border border-border">
              <h2 className="font-bold text-lg mb-3">Observaciones y Condiciones</h2>
              <textarea
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                rows={5}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30 resize-y"
              />
            </div>
          </div>

          {/* Client sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-5 border border-border">
              <h3 className="font-semibold mb-3">Cliente</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-text-muted text-xs">Nombre</span>
                  <p className="font-medium">{lead.nombre}</p>
                </div>
                {lead.cedula_ruc && (
                  <div>
                    <span className="text-text-muted text-xs">Cédula/RUC</span>
                    <p>{lead.cedula_ruc}</p>
                  </div>
                )}
                {lead.telefono && (
                  <div>
                    <span className="text-text-muted text-xs">Teléfono</span>
                    <p>{lead.telefono}</p>
                  </div>
                )}
                {lead.email && (
                  <div>
                    <span className="text-text-muted text-xs">Email</span>
                    <p>{lead.email}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-border">
              <h3 className="font-semibold mb-3">Proyecto</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-text-muted text-xs">Servicio</span>
                  <p className="font-medium">{SERVICE_LABELS[lead.service_type]}</p>
                </div>
                {lead.servicio_detalle && (
                  <div>
                    <span className="text-text-muted text-xs">Detalle</span>
                    <p>{lead.servicio_detalle}</p>
                  </div>
                )}
                {lead.ubicacion_proyecto && (
                  <div>
                    <span className="text-text-muted text-xs">Ubicación</span>
                    <p>{lead.ubicacion_proyecto}</p>
                  </div>
                )}
                {lead.metros_cuadrados && (
                  <div>
                    <span className="text-text-muted text-xs">Metros²</span>
                    <p>{lead.metros_cuadrados} m²</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-accent/5 rounded-xl p-5 border border-accent/20">
              <h3 className="font-semibold mb-2 text-accent">Resumen</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-muted">Ítems</span>
                  <span className="font-medium">{items.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Subtotal</span>
                  <span className="font-medium">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">IVA 15%</span>
                  <span>${iva.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-accent/20 text-lg">
                  <span className="font-bold">Total</span>
                  <span className="font-bold text-accent">${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Print version - only visible when printing */}
      <div className="hidden print:block" ref={printRef}>
        <style jsx>{`
          @media print {
            body { margin: 0; padding: 0; }
            @page { margin: 1.5cm; size: A4; }
          }
        `}</style>

        {/* Company header */}
        <div style={{ borderBottom: '3px solid #f59e0b', paddingBottom: '16px', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>321</h1>
              <p style={{ fontSize: '14px', color: '#64748b', margin: '2px 0 0 0' }}>Soluciones Inmobiliarias</p>
              <p style={{ fontSize: '11px', color: '#94a3b8', margin: '2px 0 0 0' }}>Quito, Ecuador</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 'bold', color: '#f59e0b', margin: 0 }}>COTIZACIÓN</h2>
              <p style={{ fontSize: '13px', color: '#475569', margin: '4px 0 0 0' }}>Nº {cotNum}</p>
              <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>
                Fecha: {format(new Date(cotFecha), "d 'de' MMMM 'de' yyyy", { locale: es })}
              </p>
              <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0 0' }}>
                Válida por: {validezDias} días
              </p>
            </div>
          </div>
        </div>

        {/* Client info */}
        <div style={{ display: 'flex', gap: '32px', marginBottom: '24px' }}>
          <div style={{ flex: 1, background: '#f8fafc', padding: '12px 16px', borderRadius: '8px' }}>
            <p style={{ fontSize: '10px', fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', margin: '0 0 6px 0' }}>Cliente</p>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b', margin: 0 }}>{lead.nombre}</p>
            {lead.cedula_ruc && <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0 0' }}>CI/RUC: {lead.cedula_ruc}</p>}
            {lead.telefono && <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0 0' }}>Tel: {lead.telefono}</p>}
            {lead.email && <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0 0' }}>Email: {lead.email}</p>}
          </div>
          <div style={{ flex: 1, background: '#f8fafc', padding: '12px 16px', borderRadius: '8px' }}>
            <p style={{ fontSize: '10px', fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', margin: '0 0 6px 0' }}>Proyecto</p>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b', margin: 0 }}>{SERVICE_LABELS[lead.service_type]}</p>
            {lead.servicio_detalle && <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0 0' }}>{lead.servicio_detalle}</p>}
            {lead.ubicacion_proyecto && <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0 0' }}>Ubicación: {lead.ubicacion_proyecto}</p>}
            {lead.metros_cuadrados && <p style={{ fontSize: '12px', color: '#475569', margin: '2px 0 0 0' }}>Área: {lead.metros_cuadrados} m²</p>}
          </div>
        </div>

        {/* Items table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#1e293b', color: 'white' }}>
              <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600' }}>#</th>
              <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600' }}>Concepto</th>
              <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: '600' }}>Descripción</th>
              <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: '600' }}>Cant.</th>
              <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: '600' }}>P. Unitario</th>
              <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: '600' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0', background: idx % 2 === 0 ? 'white' : '#f8fafc' }}>
                <td style={{ padding: '10px 12px', color: '#64748b' }}>{idx + 1}</td>
                <td style={{ padding: '10px 12px', fontWeight: '500' }}>{item.concepto || '—'}</td>
                <td style={{ padding: '10px 12px', color: '#475569' }}>{item.descripcion || '—'}</td>
                <td style={{ padding: '10px 12px', textAlign: 'center' }}>{item.cantidad}</td>
                <td style={{ padding: '10px 12px', textAlign: 'right' }}>${item.precio_unitario.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: '500' }}>${(item.cantidad * item.precio_unitario).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '32px' }}>
          <div style={{ width: '280px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e2e8f0', fontSize: '13px' }}>
              <span style={{ color: '#64748b' }}>Subtotal</span>
              <span style={{ fontWeight: '500' }}>${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e2e8f0', fontSize: '13px' }}>
              <span style={{ color: '#64748b' }}>IVA 15%</span>
              <span style={{ fontWeight: '500' }}>${iva.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', fontSize: '18px', borderTop: '2px solid #1e293b' }}>
              <span style={{ fontWeight: 'bold' }}>TOTAL</span>
              <span style={{ fontWeight: 'bold', color: '#f59e0b' }}>${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Observations */}
        <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', marginBottom: '32px' }}>
          <p style={{ fontSize: '11px', fontWeight: 'bold', color: '#94a3b8', textTransform: 'uppercase', margin: '0 0 8px 0' }}>Observaciones y Condiciones</p>
          <p style={{ fontSize: '12px', color: '#475569', margin: 0, whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{observaciones}</p>
        </div>

        {/* Signature */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '48px', paddingTop: '16px' }}>
          <div style={{ textAlign: 'center', width: '200px' }}>
            <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '8px' }}>
              <p style={{ fontSize: '12px', fontWeight: '600', margin: 0 }}>321 Soluciones Inmobiliarias</p>
              <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0' }}>Firma autorizada</p>
            </div>
          </div>
          <div style={{ textAlign: 'center', width: '200px' }}>
            <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '8px' }}>
              <p style={{ fontSize: '12px', fontWeight: '600', margin: 0 }}>{lead.nombre}</p>
              <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0' }}>Cliente</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ marginTop: '32px', paddingTop: '12px', borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
          <p style={{ fontSize: '10px', color: '#94a3b8', margin: 0 }}>
            321 Soluciones Inmobiliarias · Quito, Ecuador · www.321archlab.com
          </p>
        </div>
      </div>
    </>
  )
}
