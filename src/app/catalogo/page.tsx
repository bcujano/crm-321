'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Search, Package, Filter, ChevronDown, Calculator, Loader2, Database } from 'lucide-react'
import { CAECalculator } from '@/components/CAECalculator'
import { getAuthHeaders } from '@/lib/auth-context'

interface CatalogItem {
  id: number
  codigo: string
  categoria: string
  subcategoria: string | null
  descripcion: string
  unidad: string
  costo_materiales: number
  costo_mano_obra: number
  costo_equipo: number
  costo_directo: number
  precio_desde: number
  precio_hasta: number
}

interface Category {
  name: string
  count: number
}

export default function CatalogoPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(false)
  const [showCats, setShowCats] = useState(false)
  const [showCAE, setShowCAE] = useState(false)
  const [totalItems, setTotalItems] = useState(0)
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  // Load categories
  useEffect(() => {
    ;(async () => {
      const authH = await getAuthHeaders()
      fetch('/api/catalogo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authH },
        body: JSON.stringify({ action: 'categories' }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.categories) {
            setCategories(d.categories)
            setTotalItems(d.categories.reduce((s: number, c: Category) => s + c.count, 0))
          }
        })
        .catch(() => {})
    })()
  }, [])

  const doSearch = useCallback(async (q: string, cat: string | null) => {
    setLoading(true)
    try {
      const authH = await getAuthHeaders()
      const params = new URLSearchParams()
      if (q) params.set('q', q)
      if (cat) params.set('categoria', cat)
      params.set('limit', '600')
      const res = await fetch(`/api/catalogo?${params.toString()}`, { headers: authH })
      const data = await res.json()
      setItems(data.items || [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(query, category), 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query, category, doSearch])

  const fmt = (n: number, unidad?: string) => {
    const isPercent = unidad && (unidad.includes('%') || unidad.toLowerCase().includes('porcent'))
    if (isPercent) return `${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`
    return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Base de Precios de Construcción</h1>
          <p className="text-sm text-text-muted mt-1">
            Rubros Referenciales · {totalItems} ítems
          </p>
        </div>
        <button
          onClick={() => setShowCAE(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
        >
          <Calculator size={16} /> Calculadora CAE
        </button>
      </div>

      {/* Search & Filter bar */}
      <div className="bg-white rounded-xl p-4 border border-border space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar rubro... ej: hormigón, pintura, acero, tubería"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-border rounded-lg bg-surface-alt/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:bg-white"
            />
            {loading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-accent" size={16} />}
          </div>
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory(null)}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              !category ? 'bg-accent text-white' : 'bg-surface-alt text-text-muted hover:bg-accent/10'
            }`}
          >
            Todas ({totalItems})
          </button>
          {categories.slice(0, showCats ? undefined : 8).map((cat) => (
            <button
              key={cat.name}
              onClick={() => setCategory(cat.name === category ? null : cat.name)}
              className={`px-3 py-1 text-xs rounded-full transition-colors ${
                category === cat.name ? 'bg-accent text-white' : 'bg-surface-alt text-text-muted hover:bg-accent/10'
              }`}
            >
              {cat.name.length > 25 ? cat.name.substring(0, 25) + '…' : cat.name} ({cat.count})
            </button>
          ))}
          {categories.length > 8 && (
            <button
              onClick={() => setShowCats(!showCats)}
              className="px-3 py-1 text-xs text-accent hover:underline flex items-center gap-1"
            >
              {showCats ? 'Ver menos' : `+${categories.length - 8} más`}
              <ChevronDown size={10} className={showCats ? 'rotate-180' : ''} />
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {items.length === 0 && !loading ? (
        <div className="bg-white rounded-xl border border-border p-16 flex flex-col items-center text-text-muted">
          <Database size={48} className="mb-4 opacity-20" />
          <p className="text-sm font-medium">
            {query || category ? 'Sin resultados para esta búsqueda' : 'Escribe para buscar en el catálogo'}
          </p>
          <p className="text-xs mt-1">Busca por nombre, código o categoría de rubro</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          {/* Desktop Table (hidden on mobile) */}
          <div className="hidden lg:block">
            <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-primary text-white text-xs font-medium">
              <div className="col-span-1">Código</div>
              <div className="col-span-4">Descripción</div>
              <div className="col-span-2">Categoría</div>
              <div className="col-span-1 text-center">Unidad</div>
              <div className="col-span-1 text-right">Precio Desde</div>
              <div className="col-span-1 text-right">Precio Hasta</div>
              <div className="col-span-2 text-right">C. Directo</div>
            </div>
            <div className="divide-y divide-border">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className={`grid grid-cols-12 gap-2 px-4 py-2.5 text-xs hover:bg-accent/5 transition-colors ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-surface-alt/30'
                  }`}
                >
                  <div className="col-span-1 font-mono text-text-muted">{item.codigo}</div>
                  <div className="col-span-4">
                    <p className="font-medium text-sm leading-tight">{item.descripcion}</p>
                    {item.subcategoria && (
                      <p className="text-text-muted mt-0.5 truncate">{item.subcategoria}</p>
                    )}
                  </div>
                  <div className="col-span-2 text-text-muted truncate">{item.categoria}</div>
                  <div className="col-span-1 text-center">
                    <span className="bg-surface-alt px-1.5 py-0.5 rounded text-[10px]">{item.unidad}</span>
                  </div>
                  <div className="col-span-1 text-right text-text-muted">
                    {item.precio_desde > 0 ? fmt(item.precio_desde, item.unidad) : '—'}
                  </div>
                  <div className="col-span-1 text-right text-text-muted">
                    {item.precio_hasta > 0 ? fmt(item.precio_hasta, item.unidad) : '—'}
                  </div>
                  <div className="col-span-2 text-right font-bold text-accent">
                    {item.precio_desde > 0 ? '—' : fmt(item.costo_directo, item.unidad)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Cards (visible on mobile, hidden on lg+) */}
          <div className="lg:hidden divide-y divide-border">
            {items.map((item, idx) => (
              <div key={item.id} className={`p-3 ${idx % 2 === 0 ? 'bg-white' : 'bg-surface-alt/30'}`}>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-medium text-sm leading-tight flex-1">{item.descripcion}</p>
                  <span className="bg-surface-alt px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap">{item.unidad}</span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-[10px] text-text-muted">{item.codigo}</span>
                  <span className="text-[10px] text-text-muted truncate">{item.categoria}</span>
                </div>
                {item.subcategoria && (
                  <p className="text-[10px] text-text-muted mb-2 truncate">{item.subcategoria}</p>
                )}
                <div className="flex items-center justify-between text-xs">
                  {item.precio_desde > 0 ? (
                    <>
                      <div>
                        <span className="text-text-muted">Desde: </span>
                        <span className="font-medium">{fmt(item.precio_desde, item.unidad)}</span>
                      </div>
                      <div>
                        <span className="text-text-muted">Hasta: </span>
                        <span className="font-medium">{fmt(item.precio_hasta, item.unidad)}</span>
                      </div>
                    </>
                  ) : (
                    <div>
                      <span className="text-text-muted">C. Directo: </span>
                      <span className="font-bold text-accent">{fmt(item.costo_directo, item.unidad)}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 bg-surface-alt/50 text-xs text-text-muted border-t border-border">
            Mostrando {items.length} de {totalItems} rubros · Rubros Referenciales
          </div>
        </div>
      )}

      {/* CAE Calculator modal */}
      {showCAE && <CAECalculator onClose={() => setShowCAE(false)} />}
    </div>
  )
}
