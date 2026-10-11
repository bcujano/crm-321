'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Building2, MapPin, Bed, Bath, Car, Plus, Loader2, X, Hammer, Edit3 } from 'lucide-react'
import { fetchProperties, fetchProjects, createProperty, createProject } from '@/lib/api'
import ListaPro from '@/components/ListaPro'
import { SegmentacionAdsEditor, segmentacionParaGuardar, type SegmentacionAds } from '@/components/SegmentacionAds'

const etiquetaEstado = (v: string) => { const t = String(v || '').replace(/_/g, ' ').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Sin estado' }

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
        <div className="mb-8">
          <ListaPro<Property>
            id="propiedades" items={properties} clave={(p) => p.id} nombrePlural="propiedades" placeholderBuscar="Buscar por referencia, dirección, sector o propietario…"
            buscar={(p) => `${p.ref || ''} ${p.tipo || ''} ${p.direccion || ''} ${p.ubicacion || ''} ${p.propietario || ''} ${p.estado}`}
            href={(p) => `/properties/${p.id}`} agruparInicial="estado" ordenInicial={{ columna: 'precio', desc: true }}
            filtros={[
              { id: 'estado', titulo: 'Estado', botones: true, valor: (p) => p.estado || null, etiqueta: etiquetaEstado },
              { id: 'tipo', titulo: 'Tipo', valor: (p) => p.tipo || null },
              { id: 'operacion', titulo: 'Operación', valor: (p) => (p.precio_venta ? 'venta' : p.precio_alquiler ? 'alquiler' : null), etiqueta: (v) => (v === 'venta' ? 'En venta' : 'En alquiler') },
              { id: 'zona', titulo: 'Zona', valor: (p) => p.ubicacion || null },
              { id: 'dorm', titulo: 'Dormitorios', valor: (p) => (p.dormitorios ? String(p.dormitorios) : null), etiqueta: (v) => `${v} dormitorio${v === '1' ? '' : 's'}`, orden: ['1', '2', '3', '4', '5'] },
              { id: 'propietario', titulo: 'Propietario', valor: (p) => p.propietario || null },
            ]}
            agrupar={[
              { id: 'estado', titulo: 'Estado', valor: (p) => p.estado, etiqueta: etiquetaEstado },
              { id: 'tipo', titulo: 'Tipo', valor: (p) => p.tipo || '' },
              { id: 'zona', titulo: 'Zona', valor: (p) => p.ubicacion || '' },
              { id: 'propietario', titulo: 'Propietario', valor: (p) => p.propietario || '' },
            ]}
            resumen={(v) => {
              const venta = v.filter((p) => p.precio_venta)
              const m2 = venta.filter((p) => p.metros_construidos).map((p) => Number(p.precio_venta) / Number(p.metros_construidos))
              return (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[['Propiedades en la vista', v.length, `${v.filter((p) => p.estado === 'disponible').length} disponibles`], ['Valor en venta', `$${Math.round(venta.reduce((a, p) => a + Number(p.precio_venta), 0)).toLocaleString('es-EC')}`, `${venta.length} con precio de venta`], ['$/m² promedio', m2.length ? `$${Math.round(m2.reduce((a, x) => a + x, 0) / m2.length).toLocaleString('es-EC')}` : '—', `${m2.length} con metros y precio`], ['En alquiler', v.filter((p) => p.precio_alquiler && !p.precio_venta).length, 'solo con precio de alquiler']].map(([a, b, c]) => (
                    <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="eyebrow">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p><p className="mt-0.5 text-[11px] text-text-muted">{c}</p></div>
                  ))}
                </div>
              )
            }}
            columnas={[
              { id: 'propiedad', titulo: 'Propiedad', orden: (p) => `${p.tipo || ''} ${p.direccion || ''}`.toLowerCase(), render: (p) => <div className="min-w-[200px]"><p className="font-medium leading-snug">{p.tipo || 'Propiedad'}{p.direccion ? ` · ${p.direccion}` : ''}</p><p className="mt-0.5 text-xs text-text-muted">{p.ref || 'Sin ref.'}{p.propietario ? ` · ${p.propietario}` : ''}</p></div> },
              { id: 'estado', titulo: 'Estado', orden: (p) => p.estado, render: (p) => <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">{etiquetaEstado(p.estado)}</span> },
              { id: 'zona', titulo: 'Zona', ocultarMovil: true, orden: (p) => p.ubicacion, render: (p) => <span className="inline-flex items-center gap-1 text-xs text-text-muted">{p.ubicacion ? <><MapPin size={11} />{p.ubicacion}</> : '—'}</span> },
              { id: 'espacios', titulo: 'Espacios', ocultarMovil: true, render: (p) => <span className="inline-flex items-center gap-2.5 text-xs text-text-muted">{p.dormitorios ? <span className="inline-flex items-center gap-0.5"><Bed size={12} />{p.dormitorios}</span> : null}{p.banos ? <span className="inline-flex items-center gap-0.5"><Bath size={12} />{p.banos}</span> : null}{p.parqueaderos ? <span className="inline-flex items-center gap-0.5"><Car size={12} />{p.parqueaderos}</span> : null}{!p.dormitorios && !p.banos && !p.parqueaderos ? '—' : null}</span> },
              { id: 'm2', titulo: 'm²', alinear: 'der', ocultarMovil: true, orden: (p) => (p.metros_construidos ? Number(p.metros_construidos) : null), render: (p) => <span className="text-xs tabular-nums">{p.metros_construidos ? Number(p.metros_construidos) : '—'}</span> },
              { id: 'precio', titulo: 'Precio', alinear: 'der', orden: (p) => (p.precio_venta ? Number(p.precio_venta) : p.precio_alquiler ? Number(p.precio_alquiler) : null), render: (p) => <b className="text-sm tabular-nums">{p.precio_venta ? `$${Number(p.precio_venta).toLocaleString('es-EC')}` : p.precio_alquiler ? `$${Number(p.precio_alquiler).toLocaleString('es-EC')}/mes` : '—'}</b> },
              { id: 'm2precio', titulo: '$/m²', alinear: 'der', ocultarMovil: true, orden: (p) => (p.precio_venta && p.metros_construidos ? Number(p.precio_venta) / Number(p.metros_construidos) : null), render: (p) => <span className="text-xs tabular-nums text-text-muted">{p.precio_venta && p.metros_construidos ? `$${Math.round(Number(p.precio_venta) / Number(p.metros_construidos)).toLocaleString('es-EC')}` : '—'}</span> },
            ]}
            acciones={(p) => (
              <span className="inline-flex gap-1">
                <Link href={`/mercado/avaluo?direccion=${encodeURIComponent(p.direccion || p.ubicacion || '')}&metros=${p.metros_construidos || ''}`} className="rounded-lg border border-border px-2 py-1 text-[11px] hover:border-accent" title="Hacer avalúo de esta propiedad">Avalúo</Link>
                <Link href={`/municipio/predio?direccion=${encodeURIComponent(p.direccion || p.ubicacion || '')}`} className="hidden rounded-lg border border-border px-2 py-1 text-[11px] hover:border-accent xl:inline-block" title="Ver el predio en el Municipio">Predio</Link>
                <Link href={`/marketing/landings`} className="hidden rounded-lg border border-border px-2 py-1 text-[11px] hover:border-accent xl:inline-block" title="Crear una landing de esta propiedad">Landing</Link>
              </span>
            )}
            tarjeta={(prop) => (
              <div className="bg-white rounded-xl border border-border overflow-hidden hover:shadow-md transition-shadow h-full">
                <Link href={`/properties/${prop.id}`} className="block">
                  <div className="h-24 bg-gradient-to-br from-primary-light to-primary flex items-center justify-center"><Building2 size={32} className="text-white/30" /></div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2"><span className="text-xs text-text-muted">{prop.ref || 'Sin ref.'}</span><span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-600">{etiquetaEstado(prop.estado)}</span></div>
                    <h3 className="font-semibold text-sm">{prop.tipo} {prop.direccion ? `- ${prop.direccion}` : ''}</h3>
                    {prop.ubicacion && <p className="text-xs text-text-muted flex items-center gap-1 mt-1"><MapPin size={12} /> {prop.ubicacion}</p>}
                    <div className="flex items-center gap-3 mt-3 text-xs text-text-muted">
                      {prop.dormitorios && <span className="flex items-center gap-1"><Bed size={12} /> {prop.dormitorios}</span>}
                      {prop.banos && <span className="flex items-center gap-1"><Bath size={12} /> {prop.banos}</span>}
                      {prop.parqueaderos && <span className="flex items-center gap-1"><Car size={12} /> {prop.parqueaderos}</span>}
                      {prop.metros_construidos && <span>{Number(prop.metros_construidos)}m2</span>}
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-lg font-bold">{prop.precio_venta ? `$${Number(prop.precio_venta).toLocaleString('es-EC')}` : prop.precio_alquiler ? `$${Number(prop.precio_alquiler).toLocaleString('es-EC')}/mes` : '-'}</span>
                      {prop.metros_construidos && prop.precio_venta && <span className="text-xs text-text-muted">${Math.round(Number(prop.precio_venta) / Number(prop.metros_construidos))}/m2</span>}
                    </div>
                  </div>
                </Link>
                <div className="px-4 pb-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Link href={`/municipio/predio?direccion=${encodeURIComponent(prop.direccion || prop.ubicacion || '')}`} className="text-[11px] rounded-lg border border-border px-2 py-1 hover:border-accent">Ver el predio en el Municipio</Link>
                  <Link href={`/mercado/avaluo?direccion=${encodeURIComponent(prop.direccion || prop.ubicacion || '')}&metros=${prop.metros_construidos || ''}`} className="text-[11px] rounded-lg border border-border px-2 py-1 hover:border-accent">Hacer avalúo</Link>
                  <Link href={`/mercado/acm?zona=${encodeURIComponent(prop.ubicacion || '')}`} className="text-[11px] rounded-lg border border-border px-2 py-1 hover:border-accent">Estudio de la zona</Link>
                </div>
              </div>
            )}
          />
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
        <ListaPro<Project>
          id="proyectos" items={projects} clave={(p) => p.id} nombrePlural="proyectos" placeholderBuscar="Buscar proyecto, tipo o ubicación…"
          buscar={(p) => `${p.nombre} ${p.tipo || ''} ${p.ubicacion || ''} ${p.descripcion || ''} ${p.estado}`}
          filtros={[
            { id: 'estado', titulo: 'Estado', botones: true, valor: (p) => p.estado || null, etiqueta: (v) => (v === 'en_progreso' ? 'En progreso' : etiquetaEstado(v)) },
            { id: 'tipo', titulo: 'Tipo', valor: (p) => p.tipo || null },
            { id: 'zona', titulo: 'Ubicación', valor: (p) => p.ubicacion || null },
          ]}
          agrupar={[{ id: 'estado', titulo: 'Estado', valor: (p) => p.estado, etiqueta: (v) => (v === 'en_progreso' ? 'En progreso' : etiquetaEstado(v)) }, { id: 'tipo', titulo: 'Tipo', valor: (p) => p.tipo || '' }]}
          ordenInicial={{ columna: 'proyecto' }}
          columnas={[
            { id: 'proyecto', titulo: 'Proyecto', orden: (p) => p.nombre.toLowerCase(), render: (p) => <div className="min-w-[200px]"><p className="font-medium leading-snug">{p.nombre}</p>{p.descripcion && <p className="mt-0.5 line-clamp-1 text-xs text-text-muted">{p.descripcion}</p>}</div> },
            { id: 'tipo', titulo: 'Tipo', orden: (p) => p.tipo, render: (p) => <span className="text-xs">{p.tipo || '—'}</span> },
            { id: 'ubic', titulo: 'Ubicación', ocultarMovil: true, orden: (p) => p.ubicacion, render: (p) => <span className="text-xs text-text-muted">{p.ubicacion || '—'}</span> },
            { id: 'm2', titulo: 'm²', alinear: 'der', orden: (p) => (p.metros ? Number(p.metros) : null), render: (p) => <span className="text-xs tabular-nums">{p.metros ? Number(p.metros) : '—'}</span> },
            { id: 'precio', titulo: '$/m²', alinear: 'der', orden: (p) => (p.precio_m2 ? Number(p.precio_m2) : null), render: (p) => <b className="text-xs tabular-nums">{p.precio_m2 ? `$${Number(p.precio_m2)}` : '—'}</b> },
            { id: 'duracion', titulo: 'Duración', ocultarMovil: true, render: (p) => <span className="text-xs text-text-muted">{p.duracion || '—'}</span> },
            { id: 'estado', titulo: 'Estado', orden: (p) => p.estado, render: (p) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.estado === 'en_progreso' ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'}`}>{p.estado === 'en_progreso' ? 'En progreso' : etiquetaEstado(p.estado)}</span> },
          ]}
        />
      )}

      {showNewProperty && <NewPropertyModal onClose={() => setShowNewProperty(false)} onSave={handleNewProperty} />}
      {showNewProject && <NewProjectModal onClose={() => setShowNewProject(false)} onSave={handleNewProject} />}
    </div>
  )
}
