'use client'

import { useState, useEffect } from 'react'
import { Package, Search, Star, ExternalLink, MessageCircle, X, Video, Loader2 } from 'lucide-react'
import { EMPRESA } from '@/lib/empresa'

const CATEGORIAS = [
  { id: 'all', label: 'Todo' },
  { id: 'muebles', label: 'Muebles' },
  { id: 'cabinas_container', label: 'Cabinas Container' },
  { id: 'servicios', label: 'Servicios' },
]

export default function CatalogoPublico() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<any>(null)

  useEffect(() => {
    fetch('/api/catalogo-publico').then(r => r.json()).then(d => setProducts(d.products || [])).finally(() => setLoading(false))
  }, [])

  const filtered = products.filter(p => {
    if (filter !== 'all' && p.categoria !== filter) return false
    if (search && !p.nombre.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 size={32} className="animate-spin text-orange-500" /></div>

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white">
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          <h1 className="text-3xl sm:text-4xl font-black">{EMPRESA.nombre}</h1>
          <p className="text-gray-300 mt-2">Catalogo de Productos y Servicios</p>
          <div className="mt-6 max-w-md mx-auto relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar producto o servicio..."
              className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400" />
          </div>
          <div className="mt-4 flex justify-center gap-2 flex-wrap">
            {CATEGORIAS.map(c => (
              <button key={c.id} onClick={() => setFilter(c.id)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${filter === c.id ? 'bg-orange-500 text-white' : 'bg-white/10 text-gray-300 hover:bg-white/20'}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map(p => {
            const img = Array.isArray(p.galeria) && p.galeria.length > 0 ? p.galeria[0].url : null
            return (
              <div key={p.id} onClick={() => setSelected(p)}
                className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all cursor-pointer overflow-hidden group">
                <div className="h-48 bg-gray-100 relative overflow-hidden">
                  {img ? <img src={img} alt={p.nombre} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    : <div className="w-full h-full flex items-center justify-center"><Package size={48} className="text-gray-200" /></div>}
                  {p.destacado && <span className="absolute top-3 left-3 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1"><Star size={12} /></span>}
                </div>
                <div className="p-4">
                  <p className="text-xs text-orange-500 font-medium uppercase">{p.categoria?.replace('_', ' ')}</p>
                  <h3 className="font-bold mt-1">{p.nombre}</h3>
                  {p.descripcion_corta && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{p.descripcion_corta}</p>}
                  <div className="mt-3">
                    {p.precio ? <p className="text-xl font-black text-gray-900">${Number(p.precio).toLocaleString()}</p>
                      : p.precio_desde ? <p className="text-sm text-gray-500">Desde <span className="text-lg font-bold text-gray-900">${Number(p.precio_desde).toLocaleString()}</span></p>
                      : <p className="text-sm text-orange-500 font-medium">Consultar precio</p>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        {filtered.length === 0 && <div className="text-center py-20"><Package size={64} className="mx-auto text-gray-200 mb-4" /><p className="text-gray-400">No se encontraron productos</p></div>}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSelected(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelected(null)} className="absolute top-4 right-4 z-10 p-2 bg-white/80 rounded-full hover:bg-white"><X size={18} /></button>
            {/* Gallery */}
            {Array.isArray(selected.galeria) && selected.galeria.length > 0 && (
              <div className="flex overflow-x-auto gap-1">
                {selected.galeria.map((item: any, i: number) => (
                  item.tipo === 'video' ? (
                    <div key={i} className="w-full h-64 bg-gray-100 flex-shrink-0 flex items-center justify-center"><Video size={48} className="text-gray-300" /></div>
                  ) : (
                    <img key={i} src={item.url} alt="" className="h-64 object-cover flex-shrink-0" />
                  )
                ))}
              </div>
            )}
            <div className="p-6">
              <p className="text-xs text-orange-500 font-medium uppercase">{selected.categoria?.replace('_', ' ')}{selected.subcategoria ? ` / ${selected.subcategoria}` : ''}</p>
              <h2 className="text-2xl font-black mt-1">{selected.nombre}</h2>
              {selected.descripcion_corta && <p className="text-gray-500 mt-2">{selected.descripcion_corta}</p>}
              <div className="mt-4">
                {selected.precio ? <p className="text-3xl font-black text-gray-900">${Number(selected.precio).toLocaleString()}</p>
                  : selected.precio_desde ? <p className="text-gray-500">Desde <span className="text-2xl font-bold text-gray-900">${Number(selected.precio_desde).toLocaleString()}</span>{selected.precio_hasta ? ` — $${Number(selected.precio_hasta).toLocaleString()}` : ''}</p>
                  : null}
              </div>
              {/* Specs */}
              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                {selected.materiales?.length > 0 && <div><p className="text-xs text-gray-400">Materiales</p><p className="font-medium">{selected.materiales.join(', ')}</p></div>}
                {selected.tiempo_entrega && <div><p className="text-xs text-gray-400">Tiempo de entrega</p><p className="font-medium">{selected.tiempo_entrega}</p></div>}
                {selected.dimensiones && selected.dimensiones.largo && <div><p className="text-xs text-gray-400">Dimensiones</p><p className="font-medium">{selected.dimensiones.largo}x{selected.dimensiones.ancho}x{selected.dimensiones.alto} {selected.dimensiones.unidad}</p></div>}
              </div>
              {/* CTA */}
              <div className="mt-6 flex gap-3">
                <a href={`https://wa.me/${EMPRESA.whatsapp}?text=Hola! Me interesa: ${selected.nombre}`} target="_blank"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600">
                  <MessageCircle size={18} /> Cotizar por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="bg-gray-900 text-gray-400 text-center py-6 text-sm">
        <p>{EMPRESA.nombre}</p>
      </div>
    </div>
  )
}
