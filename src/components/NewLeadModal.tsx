'use client'

import { useState, useEffect } from 'react'
import { Lead, LeadSource, ServiceType, Property, SOURCE_LABELS, SERVICE_LABELS } from '@/types'
import { X, Plus, Trash2 } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth-context'

interface Catalogo321Item {
  id: string
  nombre: string | null
  categoria: string | null
  subcategoria: string | null
  descripcion_corta: string | null
  precio: number | null
  precio_desde: number | null
  precio_hasta: number | null
  moneda: string | null
  activo: boolean
}

interface InterestDraft {
  id: string // local uuid para key
  kind: 'property' | 'catalogo'
  property_id?: string
  catalogo_id?: string
  label: string
}

interface Props {
  onClose: () => void
  onSave: (lead: Partial<Lead>) => void
}

// Servicios que habilitan el selector de intereses
const INTEREST_SERVICES: ServiceType[] = ['compra', 'renta']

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
  const [saving, setSaving] = useState(false)

  // Intereses
  const [properties, setProperties] = useState<Property[]>([])
  const [catalogo, setCatalogo] = useState<Catalogo321Item[]>([])
  const [loadingLists, setLoadingLists] = useState(true)
  const [interests, setInterests] = useState<InterestDraft[]>([])

  // Selector draft
  const [draftKind, setDraftKind] = useState<'property' | 'catalogo'>('property')
  const [draftPropertyId, setDraftPropertyId] = useState('')
  const [draftCatalogoId, setDraftCatalogoId] = useState('')
  const [catalogoSearch, setCatalogoSearch] = useState('')

  const showInterests = INTEREST_SERVICES.includes(form.service_type)
  // El tipo de interés lo deriva del servicio automáticamente
  const derivedInterestType: 'comprar' | 'rentar' = form.service_type === 'renta' ? 'rentar' : 'comprar'

  useEffect(() => {
    async function loadLists() {
      try {
        const headers = await getAuthHeaders()
        const [propRes, catRes] = await Promise.all([
          fetch('/api/properties', { headers }),
          fetch('/api/catalogo-321', { headers }),
        ])
        const propJson = await propRes.json()
        const catJson = await catRes.json()
        if (propJson.success && Array.isArray(propJson.properties)) {
          setProperties(propJson.properties)
        }
        if (catJson.success && Array.isArray(catJson.products)) {
          setCatalogo((catJson.products as Catalogo321Item[]).filter((p) => p.activo !== false))
        }
      } catch (err) {
        console.error('Error cargando listas:', err)
      } finally {
        setLoadingLists(false)
      }
    }
    loadLists()
  }, [])

  // Reset intereses si el servicio ya no los habilita
  useEffect(() => {
    if (!showInterests && interests.length > 0) {
      setInterests([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showInterests])

  const filteredCatalogo = catalogoSearch.trim()
    ? catalogo.filter((c) => {
        const q = catalogoSearch.toLowerCase()
        return (
          (c.nombre || '').toLowerCase().includes(q) ||
          (c.categoria || '').toLowerCase().includes(q) ||
          (c.subcategoria || '').toLowerCase().includes(q) ||
          (c.descripcion_corta || '').toLowerCase().includes(q)
        )
      })
    : catalogo

  const formatPrecio = (c: Catalogo321Item): string => {
    const moneda = c.moneda || 'USD'
    if (c.precio && c.precio > 0) return ` · $${Number(c.precio).toLocaleString()} ${moneda}`
    if (c.precio_desde && c.precio_hasta) return ` · $${Number(c.precio_desde).toLocaleString()}–$${Number(c.precio_hasta).toLocaleString()} ${moneda}`
    if (c.precio_desde) return ` · desde $${Number(c.precio_desde).toLocaleString()} ${moneda}`
    return ''
  }

  const addInterest = () => {
    if (draftKind === 'property') {
      if (!draftPropertyId) return
      const prop = properties.find((p) => p.id === draftPropertyId)
      if (!prop) return
      if (interests.some((i) => i.kind === 'property' && i.property_id === draftPropertyId)) return
      const label = `${prop.tipo || 'Propiedad'} · ${prop.ubicacion || prop.direccion || prop.ref || 'Sin ubicación'}`
      setInterests([
        ...interests,
        { id: crypto.randomUUID(), kind: 'property', property_id: draftPropertyId, label },
      ])
      setDraftPropertyId('')
    } else {
      if (!draftCatalogoId) return
      const item = catalogo.find((c) => c.id === draftCatalogoId)
      if (!item) return
      if (interests.some((i) => i.kind === 'catalogo' && i.catalogo_id === draftCatalogoId)) return
      const label = `${item.categoria ? `[${item.categoria}] ` : ''}${item.nombre || 'Sin nombre'}`
      setInterests([
        ...interests,
        { id: crypto.randomUUID(), kind: 'catalogo', catalogo_id: draftCatalogoId, label },
      ])
      setDraftCatalogoId('')
      setCatalogoSearch('')
    }
  }

  const removeInterest = (id: string) => setInterests(interests.filter((i) => i.id !== id))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload: Partial<Lead> & { interests?: Array<{ property_id: string | null; catalogo_id: string | null; interest_type: 'comprar' | 'rentar' | null; notes: string | null }> } = {
        nombre: form.nombre,
        telefono: form.telefono || null,
        email: form.email || null,
        source: form.source,
        service_type: form.service_type,
        servicio_detalle: form.servicio_detalle || null,
        necesidad_score: form.necesidad_score,
        urgencia_score: form.urgencia_score,
        presupuesto_estimado: form.presupuesto_estimado ? parseFloat(form.presupuesto_estimado) : null,
        ubicacion_proyecto: form.ubicacion_proyecto || null,
        notas: form.notas || null,
      }
      if (showInterests && interests.length > 0) {
        payload.interests = interests.map((i) => ({
          property_id: i.property_id ?? null,
          catalogo_id: i.catalogo_id ?? null,
          interest_type: derivedInterestType,
          notes: null,
        }))
      }
      await onSave(payload)
    } catch {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border sticky top-0 bg-white z-10">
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

          {/* ========================= INTERESES (solo si servicio es compra/renta) ========================= */}
          {showInterests && (
            <div className="border-t border-border pt-4">
              <label className="block text-sm font-medium mb-2">
                ¿Qué le interesa {derivedInterestType === 'comprar' ? 'comprar' : 'rentar'}?
                <span className="text-xs text-text-muted font-normal ml-2">(puedes agregar varios)</span>
              </label>

              {interests.length > 0 && (
                <div className="space-y-2 mb-3">
                  {interests.map((i) => (
                    <div key={i.id} className="flex items-center justify-between gap-2 p-2 bg-surface-alt rounded-lg text-sm">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded ${i.kind === 'property' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                            {i.kind === 'property' ? 'Propiedad' : 'Producto 321'}
                          </span>
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-green-100 text-green-700">
                            {derivedInterestType === 'comprar' ? 'Comprar' : 'Rentar'}
                          </span>
                        </div>
                        <div className="truncate text-text-secondary mt-0.5">{i.label}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeInterest(i.id)}
                        className="p-1 hover:bg-red-50 rounded text-red-600"
                        aria-label="Eliminar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="border border-border rounded-lg p-3 space-y-2 bg-surface-alt/50">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDraftKind('property')}
                    className={`flex-1 px-3 py-1.5 text-xs rounded transition-colors ${draftKind === 'property' ? 'bg-accent text-white' : 'bg-white border border-border hover:bg-surface-alt'}`}
                  >
                    Propiedad
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftKind('catalogo')}
                    className={`flex-1 px-3 py-1.5 text-xs rounded transition-colors ${draftKind === 'catalogo' ? 'bg-accent text-white' : 'bg-white border border-border hover:bg-surface-alt'}`}
                  >
                    Producto 321
                  </button>
                </div>

                {draftKind === 'property' ? (
                  <select
                    value={draftPropertyId}
                    onChange={(e) => setDraftPropertyId(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                    disabled={loadingLists}
                  >
                    <option value="">
                      {loadingLists ? 'Cargando propiedades...' : properties.length === 0 ? 'No hay propiedades' : 'Selecciona propiedad...'}
                    </option>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.ref ? `#${p.ref} · ` : ''}{p.tipo || 'Propiedad'} · {p.ubicacion || p.direccion || 'Sin ubicación'}
                        {derivedInterestType === 'comprar' && p.precio_venta ? ` · $${Number(p.precio_venta).toLocaleString()}` : ''}
                        {derivedInterestType === 'rentar' && p.precio_alquiler ? ` · $${Number(p.precio_alquiler).toLocaleString()}/mes` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      value={catalogoSearch}
                      onChange={(e) => setCatalogoSearch(e.target.value)}
                      placeholder="Buscar producto 321..."
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                    <select
                      value={draftCatalogoId}
                      onChange={(e) => setDraftCatalogoId(e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                      disabled={loadingLists}
                    >
                      <option value="">
                        {loadingLists
                          ? 'Cargando productos...'
                          : filteredCatalogo.length === 0
                            ? 'Sin resultados'
                            : `Selecciona producto... (${filteredCatalogo.length})`}
                      </option>
                      {filteredCatalogo.slice(0, 200).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.categoria ? `[${c.categoria}] ` : ''}{c.nombre || 'Sin nombre'}{formatPrecio(c)}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                <button
                  type="button"
                  onClick={addInterest}
                  disabled={draftKind === 'property' ? !draftPropertyId : !draftCatalogoId}
                  className="w-full flex items-center justify-center gap-1 px-3 py-1.5 bg-accent text-white rounded-lg text-xs font-medium hover:bg-accent-light disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus size={14} /> Agregar
                </button>
              </div>
            </div>
          )}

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
              disabled={saving}
              className="flex-1 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Crear Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
