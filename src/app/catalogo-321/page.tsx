'use client'

import { useState, useEffect } from 'react'
import {
  Package, Plus, Loader2, Search, Edit2, Trash2, X, Check, Star, Eye, EyeOff,
  ExternalLink, ImagePlus, Video, DollarSign, Ruler, Clock, Tag, FileText,
} from 'lucide-react'
import { fetchCatalogo321, createCatalogo321, updateCatalogo321, deleteCatalogo321, driveToDirectUrl } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from '@/lib/toast'
import { SegmentacionAdsEditor, segmentacionParaGuardar, type SegmentacionAds } from '@/components/SegmentacionAds'
import { Lecturas } from '@/components/Lecturas'
import { lecturaCatalogo } from '@/lib/lecturas'

const CATEGORIAS = [
  { id: 'muebles', label: 'Muebles', color: 'bg-orange-100 text-orange-700' },
  { id: 'cabinas_container', label: 'Cabinas Container', color: 'bg-blue-100 text-blue-700' },
  { id: 'servicios', label: 'Servicios', color: 'bg-emerald-100 text-emerald-700' },
]

const EMPTY_FORM = {
  nombre: '', categoria: 'muebles', subcategoria: '', descripcion: '', descripcion_corta: '',
  precio: '', precio_desde: '', precio_hasta: '', galeria: [] as any[], video_url: '',
  ficha_tecnica_url: '', dimensiones: { largo: '', ancho: '', alto: '', unidad: 'cm' },
  materiales: '', tiempo_entrega: '', stock: '', especificaciones: '',
  destacado: false, activo: true,
}

export default function Catalogo321Page() {
  const { agent } = useAuth()
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [newMediaUrl, setNewMediaUrl] = useState('')
  const [newMediaTipo, setNewMediaTipo] = useState<'foto' | 'video'>('foto')

  const load = async () => {
    try {
      const data = await fetchCatalogo321()
      setProducts(data)
    } catch (e) { console.error(e) }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const filtered = products.filter(p => {
    if (filter !== 'all' && p.categoria !== filter) return false
    if (search && !p.nombre.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  // Segmentación para AdsBoom: estado aparte para enviarla solo si existe (no cambia nada para quien no la usa).
  const [segmentacion, setSegmentacion] = useState<SegmentacionAds | null>(null)
  const [tenia, setTenia] = useState(false)

  const openNew = () => {
    setSegmentacion(null); setTenia(false)
    setForm(EMPTY_FORM)
    setEditingId(null)
    setShowForm(true)
  }

  const openEdit = (p: any) => {
    setForm({
      nombre: p.nombre || '', categoria: p.categoria || 'muebles', subcategoria: p.subcategoria || '',
      descripcion: p.descripcion || '', descripcion_corta: p.descripcion_corta || '',
      precio: p.precio ?? '', precio_desde: p.precio_desde ?? '', precio_hasta: p.precio_hasta ?? '',
      galeria: Array.isArray(p.galeria) ? p.galeria : [], video_url: p.video_url || '',
      ficha_tecnica_url: p.ficha_tecnica_url || '',
      dimensiones: p.dimensiones || { largo: '', ancho: '', alto: '', unidad: 'cm' },
      materiales: Array.isArray(p.materiales) ? p.materiales.join(', ') : p.materiales || '',
      tiempo_entrega: p.tiempo_entrega || '', stock: p.stock ?? '',
      especificaciones: typeof p.especificaciones === 'object' ? JSON.stringify(p.especificaciones) : p.especificaciones || '',
      destacado: p.destacado || false, activo: p.activo ?? true,
    })
    setSegmentacion(p.segmentacion_ads || null); setTenia(!!p.segmentacion_ads)
    setEditingId(p.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const data: any = {
        ...form,
        precio: form.precio ? parseFloat(String(form.precio)) : null,
        precio_desde: form.precio_desde ? parseFloat(String(form.precio_desde)) : null,
        precio_hasta: form.precio_hasta ? parseFloat(String(form.precio_hasta)) : null,
        stock: form.stock ? parseInt(String(form.stock)) : null,
        materiales: form.materiales ? String(form.materiales).split(',').map(s => s.trim()).filter(Boolean) : [],
        especificaciones: form.especificaciones ? (() => { try { return JSON.parse(form.especificaciones) } catch { return {} } })() : {},
        dimensiones: form.dimensiones,
      }
      const seg = segmentacionParaGuardar(segmentacion)
      if (seg || tenia) data.segmentacion_ads = seg
      if (editingId) {
        await updateCatalogo321(editingId, data)
      } else {
        await createCatalogo321(data)
      }
      setShowForm(false)
      await load()
    } catch (e: any) { toast.error('Error: ' + e.message) }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Eliminar este producto?')) return
    try { await deleteCatalogo321(id); await load() } catch (e) { console.error(e) }
  }

  const addMedia = () => {
    if (!newMediaUrl.trim()) return
    setForm({ ...form, galeria: [...form.galeria, { url: driveToDirectUrl(newMediaUrl.trim()), tipo: newMediaTipo }] })
    setNewMediaUrl('')
  }

  const removeMedia = (idx: number) => setForm({ ...form, galeria: form.galeria.filter((_, i) => i !== idx) })

  const catLabel = (cat: string) => CATEGORIAS.find(c => c.id === cat) || CATEGORIAS[0]

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={32} className="animate-spin text-orange-500" /></div>

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Package size={28} className="text-orange-500" /> Catalogo 321
          </h1>
          <p className="text-sm text-text-muted mt-1">Productos, servicios y soluciones</p>
        </div>
        <div className="flex gap-2">
          <a href="/catalogo-publico" target="_blank" className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-gray-100 text-text-muted rounded-lg hover:bg-gray-200">
            <ExternalLink size={14} /> Vista publica
          </a>
          <button onClick={openNew} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600">
            <Plus size={16} /> Nuevo Producto
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: products.length, color: 'text-orange-600' },
          { label: 'Muebles', value: products.filter(p => p.categoria === 'muebles').length, color: 'text-orange-600' },
          { label: 'Cabinas', value: products.filter(p => p.categoria === 'cabinas_container').length, color: 'text-blue-600' },
          { label: 'Servicios', value: products.filter(p => p.categoria === 'servicios').length, color: 'text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-border p-4">
            <p className="text-xs text-text-muted">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* R1: las tarjetas cuentan productos; la lectura dice cuales estan listos para vender y anunciar. */}
      <Lecturas items={lecturaCatalogo(products)} titulo="¿Qué fichas están listas para vender?" className="bg-white rounded-xl border border-border p-5" />

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400/30" />
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-border rounded-lg bg-white">
          <option value="all">Todas las categorias</option>
          {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(p => {
          const cat = catLabel(p.categoria)
          const img = Array.isArray(p.galeria) && p.galeria.length > 0 ? p.galeria[0].url : null
          return (
            <div key={p.id} className={`bg-white rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow ${!p.activo ? 'opacity-50' : ''}`}>
              <div className="h-40 bg-gray-100 relative">
                {img ? <img src={img} alt={p.nombre} className="w-full h-full object-cover" /> : (
                  <div className="w-full h-full flex items-center justify-center"><Package size={40} className="text-gray-300" /></div>
                )}
                {p.destacado && <span className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5"><Star size={10} /> Destacado</span>}
                <span className={`absolute top-2 right-2 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${cat.color}`}>{cat.label}</span>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-sm truncate">{p.nombre}</h3>
                {p.descripcion_corta && <p className="text-xs text-text-muted mt-1 line-clamp-2">{p.descripcion_corta}</p>}
                <div className="flex items-center justify-between mt-3">
                  <div>
                    {p.precio ? <p className="font-bold text-orange-600">${Number(p.precio).toLocaleString()}</p>
                      : p.precio_desde ? <p className="text-xs text-text-muted">Desde ${Number(p.precio_desde).toLocaleString()}</p>
                      : <p className="text-xs text-text-muted">Consultar</p>}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(p)} className="p-1.5 hover:bg-orange-50 rounded-lg text-text-muted hover:text-orange-600"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(p.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-text-muted hover:text-red-600"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16 bg-white rounded-xl border border-border">
            <Package size={48} className="mx-auto text-text-muted/30 mb-3" />
            <p className="text-text-muted">No hay productos</p>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowForm(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-border p-4 rounded-t-2xl z-10 flex items-center justify-between">
              <h2 className="font-bold text-lg">{editingId ? 'Editar Producto' : 'Nuevo Producto'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Basic */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="text-xs text-text-muted">Nombre *</label>
                  <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
                <div>
                  <label className="text-xs text-text-muted">Categoria *</label>
                  <select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg">
                    {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-text-muted">Subcategoria</label>
                  <input value={form.subcategoria} onChange={e => setForm({ ...form, subcategoria: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" placeholder="Ej: Mesa de comedor" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-text-muted">Descripcion corta</label>
                  <input value={form.descripcion_corta} onChange={e => setForm({ ...form, descripcion_corta: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-text-muted">Descripcion completa</label>
                  <textarea value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" rows={3} />
                </div>
              </div>

              {/* Pricing */}
              <div className="border-t border-border pt-4">
                <p className="text-xs font-bold text-text-muted mb-2 flex items-center gap-1"><DollarSign size={12} /> Precios</p>
                <div className="grid grid-cols-3 gap-4">
                  <div><label className="text-xs text-text-muted">Precio fijo</label>
                    <input type="number" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                  <div><label className="text-xs text-text-muted">Desde</label>
                    <input type="number" value={form.precio_desde} onChange={e => setForm({ ...form, precio_desde: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                  <div><label className="text-xs text-text-muted">Hasta</label>
                    <input type="number" value={form.precio_hasta} onChange={e => setForm({ ...form, precio_hasta: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                </div>
              </div>

              {/* Specs */}
              <div className="border-t border-border pt-4">
                <p className="text-xs font-bold text-text-muted mb-2 flex items-center gap-1"><Ruler size={12} /> Especificaciones</p>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-xs text-text-muted">Materiales (coma sep.)</label>
                    <input value={form.materiales} onChange={e => setForm({ ...form, materiales: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" placeholder="Madera, Acero, Vidrio" /></div>
                  <div><label className="text-xs text-text-muted">Tiempo entrega</label>
                    <input value={form.tiempo_entrega} onChange={e => setForm({ ...form, tiempo_entrega: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" placeholder="15-30 dias" /></div>
                  <div><label className="text-xs text-text-muted">Stock</label>
                    <input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                  <div><label className="text-xs text-text-muted">Ficha tecnica (URL PDF)</label>
                    <input value={form.ficha_tecnica_url} onChange={e => setForm({ ...form, ficha_tecnica_url: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                </div>
              </div>

              {/* Gallery */}
              <div className="border-t border-border pt-4">
                <p className="text-xs font-bold text-text-muted mb-2 flex items-center gap-1"><ImagePlus size={12} /> Galeria ({form.galeria.length})</p>
                <div className="flex gap-2 mb-2">
                  <select value={newMediaTipo} onChange={e => setNewMediaTipo(e.target.value as any)} className="px-2 py-2 text-sm border border-border rounded-lg">
                    <option value="foto">Foto</option><option value="video">Video</option>
                  </select>
                  <input value={newMediaUrl} onChange={e => setNewMediaUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addMedia())}
                    className="flex-1 px-3 py-2 text-sm border border-border rounded-lg" placeholder="URL foto/video o Google Drive..." />
                  <button onClick={addMedia} className="px-3 py-2 bg-orange-500 text-white rounded-lg"><ImagePlus size={16} /></button>
                </div>
                {form.galeria.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {form.galeria.map((item: any, idx: number) => (
                      <div key={idx} className="relative group">
                        {item.tipo === 'video' ? (
                          <div className="w-16 h-16 rounded-lg bg-gray-100 border flex items-center justify-center"><Video size={20} className="text-gray-400" /></div>
                        ) : (
                          <img src={item.url} alt="" className="w-16 h-16 rounded-lg object-cover border" onError={e => { (e.target as HTMLImageElement).className = 'w-16 h-16 rounded-lg bg-red-50 border-red-200' }} />
                        )}
                        <button onClick={() => removeMedia(idx)} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100"><X size={10} /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {form.categoria !== 'muebles' && (
                <SegmentacionAdsEditor key={editingId || 'nuevo'} value={segmentacion} onChange={setSegmentacion} />
              )}

              {/* Toggles */}
              <div className="border-t border-border pt-4 flex gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.destacado} onChange={e => setForm({ ...form, destacado: e.target.checked })} className="rounded" /> Destacado
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.activo} onChange={e => setForm({ ...form, activo: e.target.checked })} className="rounded" /> Activo
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-border p-4 flex justify-end gap-2 rounded-b-2xl">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">Cancelar</button>
              <button onClick={handleSave} disabled={saving || !form.nombre}
                className="px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-50 inline-flex items-center gap-2">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                {editingId ? 'Guardar' : 'Crear'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
