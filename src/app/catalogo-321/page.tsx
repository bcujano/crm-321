'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ListaPro from '@/components/ListaPro'
import { getAuthHeaders } from '@/lib/auth-context'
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
  const [vista, setVista] = useState<'productos' | 'servicios'>('productos')
  const [landingsPorFuente, setLandingsPorFuente] = useState<Record<string, { id: string; estado: string }>>({})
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

  // Landings creadas desde cada producto o servicio (para verlo en la lista y crear una con un clic).
  const cargarLandings = async () => {
    try {
      const r = await fetch('/api/landings', { headers: await getAuthHeaders() }); const j = await r.json()
      setLandingsPorFuente(Object.fromEntries((j.landings || []).filter((l: any) => l.fuente_tabla === 'catalogo_321' && l.fuente_id).map((l: any) => [l.fuente_id, { id: l.id, estado: l.estado }])))
    } catch { /* sin landings */ }
  }
  useEffect(() => { cargarLandings() }, [])
  const router = useRouter()
  const crearLanding = async (p: any) => {
    try {
      const r = await fetch('/api/landings', { method: 'POST', headers: { ...(await getAuthHeaders()), 'Content-Type': 'application/json' }, body: JSON.stringify({ titulo: p.nombre, tipo: p.categoria === 'servicios' ? 'servicio' : 'producto', fuente_tabla: 'catalogo_321', fuente_id: p.id }) })
      const j = await r.json(); if (!r.ok) throw new Error(j.error)
      router.push(`/marketing/landings/${j.id}`)
    } catch (e: any) { toast.error(e.message || 'No se pudo crear la landing') }
  }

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

      {/* Productos y servicios van separados: cada uno con su lista de trabajo (buscar, filtrar, agrupar, ordenar) */}
      <div className="flex gap-1 border-b border-border">
        {([['productos', 'Productos', products.filter((p) => p.categoria !== 'servicios').length], ['servicios', 'Servicios', products.filter((p) => p.categoria === 'servicios').length]] as const).map(([id, label, n]) => (
          <button key={id} onClick={() => setVista(id)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${vista === id ? 'border-orange-500 font-medium text-orange-600' : 'border-transparent text-text-muted hover:text-text'}`}>{label} <span className="text-xs text-text-muted">({n})</span></button>
        ))}
      </div>

      {/* R1: las tarjetas cuentan productos; la lectura dice cuales estan listos para vender y anunciar. */}
      <Lecturas items={lecturaCatalogo(products)} titulo="¿Qué fichas están listas para vender?" className="bg-white rounded-xl border border-border p-5" />

      <ListaPro<any>
        id={`catalogo-${vista}`} items={products.filter((p) => (vista === 'servicios' ? p.categoria === 'servicios' : p.categoria !== 'servicios'))} clave={(p) => p.id} nombrePlural={vista}
        placeholderBuscar={vista === 'servicios' ? 'Buscar servicio…' : 'Buscar producto, material, categoría…'}
        buscar={(p) => `${p.nombre} ${p.descripcion_corta || ''} ${p.subcategoria || ''} ${catLabel(p.categoria).label} ${Array.isArray(p.materiales) ? p.materiales.join(' ') : ''}`}
        agruparInicial={vista === 'servicios' ? 'sub' : 'cat'}
        agrupar={[
          { id: 'cat', titulo: 'Categoría', valor: (p) => p.categoria, etiqueta: (v) => catLabel(v).label },
          { id: 'sub', titulo: 'Tipo', valor: (p) => p.subcategoria || '' },
          { id: 'estado', titulo: 'Estado', valor: (p) => (p.activo ? 'Activo' : 'Inactivo') },
          { id: 'precio', titulo: 'Precio', valor: (p) => (p.precio ? 'Con precio' : p.precio_desde ? 'Precio desde' : 'Por consultar') },
        ]}
        filtros={[
          { id: 'cat', titulo: 'Categoría', botones: true, valor: (p) => p.categoria, etiqueta: (v) => catLabel(v).label },
          { id: 'estado', titulo: 'Estado', valor: (p) => (p.activo ? 'activo' : 'inactivo'), etiqueta: (v) => (v === 'activo' ? 'Activos' : 'Inactivos') },
          { id: 'dest', titulo: 'Destacado', valor: (p) => (p.destacado ? 'si' : 'no'), etiqueta: (v) => (v === 'si' ? 'Destacados' : 'No destacados') },
          { id: 'precio', titulo: 'Precio', valor: (p) => (p.precio ? 'con' : p.precio_desde ? 'desde' : 'consultar'), etiqueta: (v) => ({ con: 'Con precio', desde: 'Precio desde', consultar: 'Por consultar' } as Record<string, string>)[v] || v },
          { id: 'fotos', titulo: 'Fotos', valor: (p) => (Array.isArray(p.galeria) && p.galeria.length ? 'con' : 'sin'), etiqueta: (v) => (v === 'con' ? 'Con fotos' : 'Sin fotos') },
          { id: 'landing', titulo: 'Landing', valor: (p) => (landingsPorFuente[p.id] ? landingsPorFuente[p.id].estado : 'ninguna'), etiqueta: (v) => ({ publicado: 'Landing publicada', borrador: 'Landing en borrador', archivado: 'Landing archivada', ninguna: 'Sin landing' } as Record<string, string>)[v] || v },
        ]}
        ordenInicial={{ columna: 'nombre' }}
        resumen={(v, todos) => (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[['En la vista', v.length, `de ${todos.length}`], ['Activos', v.filter((p) => p.activo).length, 'visibles en el catálogo público'], ['Con precio oficial', v.filter((p) => p.precio).length, 'el agente puede darlo'], ['Con landing', v.filter((p) => landingsPorFuente[p.id]).length, `${v.filter((p) => landingsPorFuente[p.id]?.estado === 'publicado').length} publicadas`]].map(([a, b, c]) => (
              <div key={String(a)} className="rounded-xl border border-border bg-white p-4"><p className="text-xs text-text-muted">{a}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{b}</p><p className="mt-0.5 text-[11px] text-text-muted">{c}</p></div>
            ))}
          </div>
        )}
        columnas={[
          { id: 'nombre', titulo: 'Nombre', orden: (p) => String(p.nombre).toLowerCase(), render: (p) => {
            const img = Array.isArray(p.galeria) && p.galeria.length > 0 ? p.galeria[0].url : null
            return (
              <button onClick={() => openEdit(p)} className="flex min-w-[240px] items-center gap-3 text-left">
                <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">{img ? <img src={img} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <Package size={20} className="m-3.5 text-gray-300" />}</span>
                <span className="min-w-0"><span className="flex items-center gap-1.5 font-medium">{p.nombre}{p.destacado && <Star size={12} className="shrink-0 fill-yellow-400 text-yellow-500" />}</span>{p.descripcion_corta && <span className="line-clamp-1 text-xs text-text-muted">{p.descripcion_corta}</span>}</span>
              </button>
            )
          } },
          { id: 'cat', titulo: 'Categoría', orden: (p) => p.categoria, render: (p) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${catLabel(p.categoria).color}`}>{catLabel(p.categoria).label}</span> },
          { id: 'precio', titulo: 'Precio', alinear: 'der', orden: (p) => (p.precio ? Number(p.precio) : p.precio_desde ? Number(p.precio_desde) : null), render: (p) => p.precio ? <b className="tabular-nums text-orange-600">${Number(p.precio).toLocaleString()}</b> : p.precio_desde ? <span className="text-xs text-text-muted">Desde ${Number(p.precio_desde).toLocaleString()}</span> : <span className="text-xs text-text-muted">Consultar</span> },
          { id: 'entrega', titulo: vista === 'servicios' ? 'Duración' : 'Entrega y stock', ocultarMovil: true, render: (p) => <span className="text-xs">{[p.tiempo_entrega, p.stock != null && vista !== 'servicios' ? `${p.stock} en stock` : ''].filter(Boolean).join(' · ') || <span className="text-text-muted">—</span>}</span> },
          { id: 'fotos', titulo: 'Fotos', alinear: 'centro', ocultarMovil: true, orden: (p) => (Array.isArray(p.galeria) ? p.galeria.length : 0), render: (p) => <span className="text-xs tabular-nums">{Array.isArray(p.galeria) ? p.galeria.length : 0}</span> },
          { id: 'estado', titulo: 'Estado', orden: (p) => (p.activo ? 0 : 1), render: (p) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${p.activo ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>{p.activo ? 'Activo' : 'Inactivo'}</span> },
          { id: 'landing', titulo: 'Landing', ocultarMovil: true, render: (p) => {
            const l = landingsPorFuente[p.id]
            return l ? <Link href={`/marketing/landings/${l.id}`} className="text-xs text-accent hover:underline">{l.estado === 'publicado' ? 'Publicada' : l.estado === 'archivado' ? 'Archivada' : 'En borrador'}</Link> : <button onClick={() => crearLanding(p)} className="text-xs text-text-muted underline hover:text-accent">Crear</button>
          } },
        ]}
        acciones={(p) => <div className="flex justify-end gap-0.5"><button onClick={() => openEdit(p)} aria-label="Editar" className="rounded-lg p-1.5 text-text-muted hover:bg-orange-50 hover:text-orange-600"><Edit2 size={14} /></button><button onClick={() => handleDelete(p.id)} aria-label="Eliminar" className="rounded-lg p-1.5 text-text-muted hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button></div>}
        tarjeta={(p) => {
          const cat = catLabel(p.categoria), img = Array.isArray(p.galeria) && p.galeria.length > 0 ? p.galeria[0].url : null
          return (
            <div className={`overflow-hidden rounded-xl border border-border bg-white transition-shadow hover:shadow-lg ${!p.activo ? 'opacity-50' : ''}`}>
              <div className="relative h-36 bg-gray-100">{img ? <img src={img} alt={p.nombre} referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Package size={36} className="text-gray-300" /></div>}<span className={`absolute right-2 top-2 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${cat.color}`}>{cat.label}</span></div>
              <div className="p-3"><p className="truncate text-sm font-semibold">{p.nombre}</p><div className="mt-2 flex items-center justify-between"><span className="text-sm font-bold text-orange-600">{p.precio ? `$${Number(p.precio).toLocaleString()}` : p.precio_desde ? `Desde $${Number(p.precio_desde).toLocaleString()}` : 'Consultar'}</span><button onClick={() => openEdit(p)} className="rounded-lg p-1.5 text-text-muted hover:bg-orange-50"><Edit2 size={14} /></button></div></div>
            </div>
          )
        }}
      />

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
                {/* La cargotectura no se edita aquí: su precio sale del cálculo y se publica con el script (un precio, un lugar). */}
                {String(form.especificaciones).includes('"origen":"cargotectura.py"') ? (
                  <p className="rounded-lg bg-gray-50 p-3 text-xs text-text-muted">Precio calculado por región: de ${Number(form.precio_desde).toLocaleString()} a ${Number(form.precio_hasta).toLocaleString()} más IVA, según la región. Se cambia en el cálculo de cargotectura y se vuelve a publicar; aquí no se edita. <Link href="/precios" className="text-orange-600 hover:underline">Ver en la Lista de precios</Link></p>
                ) : (
                <div className="grid grid-cols-3 gap-4">
                  <div><label className="text-xs text-text-muted">Precio fijo</label>
                    <input type="number" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                  <div><label className="text-xs text-text-muted">Desde</label>
                    <input type="number" value={form.precio_desde} onChange={e => setForm({ ...form, precio_desde: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                  <div><label className="text-xs text-text-muted">Hasta</label>
                    <input type="number" value={form.precio_hasta} onChange={e => setForm({ ...form, precio_hasta: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-border rounded-lg" /></div>
                </div>
                )}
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
