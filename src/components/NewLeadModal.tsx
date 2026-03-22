'use client'

import { useState } from 'react'
import { Lead, LeadSource, ServiceType, SOURCE_LABELS, SERVICE_LABELS } from '@/types'
import { X } from 'lucide-react'

interface Props {
  onClose: () => void
  onSave: (lead: Lead) => void
}

export function NewLeadModal({ onClose, onSave }: Props) {
  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    email: '',
    source: 'facebook' as LeadSource,
    service_type: 'construccion_convencional' as ServiceType,
    servicio_detalle: '',
    presupuesto_estimado: '',
    ubicacion_proyecto: '',
    notas: '',
    necesidad_score: 3,
    urgencia_score: 3,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const now = new Date().toISOString()
    const newLead: Lead = {
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
      nombre: form.nombre,
      telefono: form.telefono || null,
      email: form.email || null,
      cedula_ruc: null,
      stage: 'nuevo',
      temperature: 'tibio',
      source: form.source,
      service_type: form.service_type,
      servicio_detalle: form.servicio_detalle || null,
      necesidad_score: form.necesidad_score,
      urgencia_score: form.urgencia_score,
      presupuesto_estimado: form.presupuesto_estimado ? parseFloat(form.presupuesto_estimado) : null,
      tiene_terreno: false,
      tiene_financiamiento: false,
      agente_asignado: 'Byron',
      ultimo_contacto: now,
      proximo_seguimiento: null,
      seguimientos_enviados: 0,
      secuencia_activa: null,
      ubicacion_proyecto: form.ubicacion_proyecto || null,
      metros_cuadrados: null,
      tipo_proyecto: null,
      cotizacion_numero: null,
      cotizacion_monto: null,
      cotizacion_fecha: null,
      motivo_perdida: null,
      fecha_cierre: null,
      monto_cerrado: null,
      notas: form.notas || null,
      whatsapp_conversation_id: null,
      tags: null,
    }
    onSave(newLead)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-bold text-lg">Nuevo Lead</h2>
          <button onClick={onClose} className="p-1 hover:bg-surface-alt rounded">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre *</label>
            <input
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder="Nombre completo"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Teléfono</label>
              <input
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="0991234567"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="email@ejemplo.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Origen</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {Object.entries(SOURCE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Servicio</label>
              <select
                value={form.service_type}
                onChange={(e) => setForm({ ...form, service_type: e.target.value as ServiceType })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {Object.entries(SERVICE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Detalle del servicio</label>
            <input
              value={form.servicio_detalle}
              onChange={(e) => setForm({ ...form, servicio_detalle: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
              placeholder="Ej: Casa 200m2 en Cumbayá"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Presupuesto estimado ($)</label>
              <input
                type="number"
                value={form.presupuesto_estimado}
                onChange={(e) => setForm({ ...form, presupuesto_estimado: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="150000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ubicación</label>
              <input
                value={form.ubicacion_proyecto}
                onChange={(e) => setForm({ ...form, ubicacion_proyecto: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                placeholder="Quito, Cumbayá..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Necesidad (0-5)</label>
              <input
                type="range"
                min="0"
                max="5"
                value={form.necesidad_score}
                onChange={(e) => setForm({ ...form, necesidad_score: parseInt(e.target.value) })}
                className="w-full"
              />
              <span className="text-xs text-text-muted">{form.necesidad_score}/5</span>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Urgencia (0-5)</label>
              <input
                type="range"
                min="0"
                max="5"
                value={form.urgencia_score}
                onChange={(e) => setForm({ ...form, urgencia_score: parseInt(e.target.value) })}
                className="w-full"
              />
              <span className="text-xs text-text-muted">{form.urgencia_score}/5</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Notas</label>
            <textarea
              value={form.notas}
              onChange={(e) => setForm({ ...form, notas: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none"
              placeholder="Observaciones, contexto..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors"
            >
              Crear Lead
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
