'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Building2, MapPin, Bed, Bath, Car, Plus, Loader2, X, Hammer, Edit3 } from 'lucide-react'
import { fetchProperties, fetchProjects, createProperty, createProject } from '@/lib/api'
import { SegmentacionAdsEditor, segmentacionParaGuardar, type SegmentacionAds } from '@/components/SegmentacionAds'

interface Property {
  id: string
  ref: string | null
  tipo: string | null
  ubicacion: string | null
  direccion: string | null
  metros_construidos: number | null
  metros_terreno: number | null
  dormitorios: number | null
  banos: number | null
  parqueaderos: number | null
  precio_venta: number | null
  precio_alquiler: number | null
  estado: string
  propietario: string | null
}

interface Project {
  id: string
  nombre: string
  tipo: string | null
  ubicacion: string | null
  metros: number | null
  precio_m2: number | null
  duracion: string | null
  estado: string
  descripcion: string | null
}

function NewPropertyModal({ onClose, onSave }: { onClose: () => void; onSave: (data: Record<string, unknown>) => void }) {
  const [form, setForm] = useState({
    ref: '', tipo: 'Casa', ubicacion: '', direccion: '',
    metros_construidos: '', metros_terreno: '',
    dormitorios: '', banos: '', parqueaderos: '',
    precio_venta: '', precio_alquiler: '',
    propietario: '',
  })
  const [segmentacion, setSegmentacion] = useState<SegmentacionAds | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await onSave({
      ref: form.ref || null,
      tipo: form.tipo,
      ubicacion: form.ubicacion || null,
      direccion: form.direccion || null,
      metros_construidos: form.metros_construidos ? parseFloat(form.metros_construidos) : null,
      metros_terreno: form.metros_terreno ? parseFloat(form.metros_terreno) : null,
      dormitorios: form.dormitorios ? parseInt(form.dormitorios) : null,
      banos: form.banos ? parseInt(form.banos) : null,
      parqueaderos: form.parqueaderos ? parseInt(form.parqueaderos) : null,
      precio_venta: form.precio_venta ? parseFloat(form.precio_venta) : null,
      precio_alquiler: form.precio_alquiler ? parseFloat(form.precio_alquiler) : null,
      propietario: form.propietario || null,
      ...(segmentacionParaGuardar(segmentacion) ? { segmentacion_ads: segmentacionParaGuardar(segmentacion) } : {}),
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-bold text-lg">Nueva Propiedad</h2>
          <button onClick={onClose} className="p-1 hover:bg-surface-alt rounded"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Referencia</label>
              <input value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="EHO123456" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tipo *</label>
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20">
                <option>Casa</option><option>Departamento</option><option>Terreno</option><option>Local Comercial</option><option>Oficina</option><option>Bodega</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Ubicación</label>
              <input value={form.ubicacion} onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Los Chillos" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Dirección</label>
              <input value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Urb. Prados..." />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">m2 construidos</label>
              <input type="number" value={form.metros_construidos} onChange={(e) => setForm({ ...form, metros_construidos: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">m2 terreno</label>
              <input type="number" value={form.metros_terreno} onChange={(e) => setForm({ ...form, metros_terreno: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Propietario</label>
              <input value={form.propietario} onChange={(e) => setForm({ ...form, propietario: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Dormitorios</label>
              <input type="number" value={form.dormitorios} onChange={(e) => setForm({ ...form, dormitorios: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Baños</label>
              <input type="number" value={form.banos} onChange={(e) => setForm({ ...form, banos: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Parqueaderos</label>
              <input type="number" value={form.parqueaderos} onChange={(e) => setForm({ ...form, parqueaderos: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Precio venta ($)</label>
              <input type="number" value={form.precio_venta} onChange={(e) => setForm({ ...form, precio_venta: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Precio alquiler ($)</label>
              <input type="number" value={form.precio_alquiler} onChange={(e) => setForm({ ...form, precio_alquiler: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
          </div>
          <SegmentacionAdsEditor value={segmentacion} onChange={setSegmentacion} />
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light disabled:opacity-50">
              {saving ? 'Guardando...' : 'Crear Propiedad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function NewProjectModal({ onClose, onSave }: { onClose: () => void; onSave: (data: Record<string, unknown>) => void }) {
  const [form, setForm] = useState({
    nombre: '', tipo: 'Residencial', ubicacion: '',
    metros: '', precio_m2: '', duracion: '', descripcion: '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await onSave({
      nombre: form.nombre,
      tipo: form.tipo,
      ubicacion: form.ubicacion || null,
      metros: form.metros ? parseFloat(form.metros) : null,
      precio_m2: form.precio_m2 ? parseFloat(form.precio_m2) : null,
      duracion: form.duracion || null,
      descripcion: form.descripcion || null,
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-bold text-lg">Nuevo Proyecto</h2>
          <button onClick={onClose} className="p-1 hover:bg-surface-alt rounded"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre *</label>
            <input required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Gasolinera Platinum" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Tipo</label>
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20">
                <option>Residencial</option><option>Comercial</option><option>Industrial</option><option>Mixto</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ubicación</label>
              <input value={form.ubicacion} onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="Quito - Norte" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">m2</label>
              <input type="number" value={form.metros} onChange={(e) => setForm({ ...form, metros: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">$/m2</label>
              <input type="number" value={form.precio_m2} onChange={(e) => setForm({ ...form, precio_m2: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Duración</label>
              <input value={form.duracion} onChange={(e) => setForm({ ...form, duracion: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20" placeholder="6 meses" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Descripción</label>
            <textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} rows={2}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none" placeholder="Detalle del proyecto..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-border rounded-lg text-sm hover:bg-surface-alt">Cancelar</button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light disabled:opacity-50">
              {saving ? 'Guardando...' : 'Crear Proyecto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewProperty, setShowNewProperty] = useState(false)
  const [showNewProject, setShowNewProject] = useState(false)

  useEffect(() => {
    Promise.all([fetchProperties(), fetchProjects()]).then(([props, projs]) => {
      setProperties(props as unknown as Property[])
      setProjects(projs as unknown as Project[])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const handleNewProperty = async (data: Record<string, unknown>) => {
    const prop = await createProperty(data)
    setProperties((prev) => [prop as unknown as Property, ...prev])
    setShowNewProperty(false)
  }

  const handleNewProject = async (data: Record<string, unknown>) => {
    const proj = await createProject(data)
    setProjects((prev) => [proj as unknown as Project, ...prev])
    setShowNewProject(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-accent" size={32} />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Propiedades e Inventario</h1>
          <p className="text-sm text-text-muted mt-1">
            {properties.length} propiedades · {projects.length} proyectos
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Inventario Activo</h2>
        <button onClick={() => setShowNewProperty(true)}
          className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors">
          <Plus size={16} /> Nueva Propiedad
        </button>
      </div>

      {properties.length === 0 ? (
        <div className="bg-white rounded-xl border border-border p-12 text-center mb-8">
          <Building2 size={40} className="mx-auto text-text-muted mb-3" />
          <p className="text-text-muted">No hay propiedades registradas</p>
          <button onClick={() => setShowNewProperty(true)} className="mt-3 text-sm text-accent hover:underline">Agregar primera propiedad</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {properties.map((prop) => (
            <div key={prop.id} className="bg-white rounded-xl border border-border overflow-hidden hover:shadow-md transition-shadow">
            <Link href={`/properties/${prop.id}`} className="block">
              <div className="h-28 bg-gradient-to-br from-primary-light to-primary flex items-center justify-center relative">
                <Building2 size={36} className="text-white/30" />
                <span
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-2 right-2"
                >
                  <Link href={`/properties/${prop.id}`} className="p-1.5 bg-white/90 rounded-lg hover:bg-white transition-colors">
                    <Edit3 size={14} className="text-text-muted" />
                  </Link>
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-text-muted">{prop.ref || 'Sin ref.'}</span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-600">
                    {prop.estado}
                  </span>
                </div>
                <h3 className="font-semibold text-sm">{prop.tipo} {prop.direccion ? `- ${prop.direccion}` : ''}</h3>
                {prop.ubicacion && (
                  <p className="text-xs text-text-muted flex items-center gap-1 mt-1">
                    <MapPin size={12} /> {prop.ubicacion}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-3 text-xs text-text-muted">
                  {prop.dormitorios && <span className="flex items-center gap-1"><Bed size={12} /> {prop.dormitorios}</span>}
                  {prop.banos && <span className="flex items-center gap-1"><Bath size={12} /> {prop.banos}</span>}
                  {prop.parqueaderos && <span className="flex items-center gap-1"><Car size={12} /> {prop.parqueaderos}</span>}
                  {prop.metros_construidos && <span>{Number(prop.metros_construidos)}m2</span>}
                </div>

                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-lg font-bold">
                    {prop.precio_venta ? `$${Number(prop.precio_venta).toLocaleString()}` : prop.precio_alquiler ? `$${Number(prop.precio_alquiler).toLocaleString()}/mes` : '-'}
                  </span>
                  {prop.metros_construidos && prop.precio_venta && (
                    <span className="text-xs text-text-muted">
                      ${Math.round(Number(prop.precio_venta) / Number(prop.metros_construidos))}/m2
                    </span>
                  )}
                </div>
              </div>
            </Link>
            {/* La ficha deja de ser una isla: desde aquí se salta a lo que el CRM ya sabe de ese
                inmueble. Byron pidió conectar Operación con el resto del sistema, y esto es lo que
                de verdad se usa: qué se puede construir en el lote y cuánto vale. */}
            <div className="px-4 pb-3 flex flex-wrap gap-2 border-t border-border pt-3">
              <Link href={`/municipio/predio?direccion=${encodeURIComponent(prop.direccion || prop.ubicacion || '')}`}
                className="text-[11px] rounded-lg border border-border px-2 py-1 hover:border-accent">
                Ver el predio en el Municipio
              </Link>
              <Link href={`/mercado/avaluo?direccion=${encodeURIComponent(prop.direccion || prop.ubicacion || '')}&metros=${prop.metros_construidos || ''}`}
                className="text-[11px] rounded-lg border border-border px-2 py-1 hover:border-accent">
                Hacer avalúo
              </Link>
              <Link href={`/mercado/acm?zona=${encodeURIComponent(prop.ubicacion || '')}`}
                className="text-[11px] rounded-lg border border-border px-2 py-1 hover:border-accent">
                Estudio de la zona
              </Link>
            </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Portafolio de Proyectos</h2>
        <button onClick={() => setShowNewProject(true)}
          className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-light transition-colors">
          <Plus size={16} /> Nuevo Proyecto
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="bg-white rounded-xl border border-border p-12 text-center">
          <Hammer size={40} className="mx-auto text-text-muted mb-3" />
          <p className="text-text-muted">No hay proyectos registrados</p>
          <button onClick={() => setShowNewProject(true)} className="mt-3 text-sm text-accent hover:underline">Agregar primer proyecto</button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-text-muted border-b border-border">
                <th className="text-left px-4 py-3 font-medium">Proyecto</th>
                <th className="text-left px-4 py-3 font-medium">Tipo</th>
                <th className="text-left px-4 py-3 font-medium">Ubicación</th>
                <th className="text-right px-4 py-3 font-medium">m2</th>
                <th className="text-right px-4 py-3 font-medium">$/m2</th>
                <th className="text-left px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((proj) => (
                <tr key={proj.id} className="border-b border-border last:border-0 hover:bg-surface-alt">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium">{proj.nombre}</p>
                    {proj.descripcion && <p className="text-xs text-text-muted">{proj.descripcion}</p>}
                  </td>
                  <td className="px-4 py-3 text-sm">{proj.tipo}</td>
                  <td className="px-4 py-3 text-sm text-text-muted">{proj.ubicacion}</td>
                  <td className="px-4 py-3 text-sm text-right">{proj.metros ? Number(proj.metros) : '-'}</td>
                  <td className="px-4 py-3 text-sm text-right font-medium">{proj.precio_m2 ? `$${Number(proj.precio_m2)}` : '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      proj.estado === 'en_progreso' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'
                    }`}>
                      {proj.estado === 'en_progreso' ? 'En progreso' : proj.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showNewProperty && <NewPropertyModal onClose={() => setShowNewProperty(false)} onSave={handleNewProperty} />}
      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} onSave={handleNewProject} />}
    </div>
  )
}
