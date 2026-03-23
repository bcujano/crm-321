'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Package, X, Loader2, ChevronDown } from 'lucide-react'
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

interface CatalogSearchProps {
  onSelect: (item: CatalogItem) => void
  onClose: () => void
}

export function CatalogSearch({ onSelect, onClose }: CatalogSearchProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [categories, setCategories] = useState<{ name: string; count: number }[]>([])
  const [results, setResults] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(false)
  const [showCats, setShowCats] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  // Load categories on mount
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
          if (d.categories) setCategories(d.categories)
        })
        .catch(() => {})
    })()

    inputRef.current?.focus()
  }, [])

  const doSearch = useCallback(
    async (q: string, cat: string | null) => {
      setLoading(true)
      try {
        const authH = await getAuthHeaders()
        const params = new URLSearchParams()
        if (q) params.set('q', q)
        if (cat) params.set('categoria', cat)
        params.set('limit', '40')
        const res = await fetch(`/api/catalogo?${params.toString()}`, { headers: authH })
        const data = await res.json()
        setResults(data.items || [])
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      doSearch(query, category)
    }, 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query, category, doSearch])

  const fmt = (n: number, unidad?: string) => {
    const isPercent = unidad && (unidad.includes('%') || unidad.toLowerCase().includes('porcent'))
    if (isPercent) return `${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`
    return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-[10vh]" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[75vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-border">
          <Package className="text-accent" size={20} />
          <h2 className="text-lg font-bold flex-1">Rubros y Precios Referenciales</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-alt transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Search bar */}
        <div className="p-4 border-b border-border space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar rubro... ej: hormigón, pintura, acero"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-border rounded-lg bg-surface-alt/50 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:bg-white"
            />
            {loading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-accent" size={16} />}
          </div>

          {/* Category filter */}
          <div className="relative">
            <button
              onClick={() => setShowCats(!showCats)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-surface-alt transition-colors"
            >
              {category || 'Todas las categorías'}
              <ChevronDown size={12} />
            </button>
            {category && (
              <button
                onClick={() => setCategory(null)}
                className="ml-2 text-xs text-red-500 hover:underline"
              >
                Limpiar
              </button>
            )}
            {showCats && (
              <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto w-80">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    onClick={() => {
                      setCategory(cat.name)
                      setShowCats(false)
                    }}
                    className="w-full text-left px-3 py-2 text-xs hover:bg-accent/5 flex justify-between items-center"
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="text-text-muted ml-2 shrink-0">({cat.count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto">
          {results.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-text-muted">
              <Package size={40} className="mb-3 opacity-30" />
              <p className="text-sm">{query ? 'Sin resultados' : 'Busca un rubro para agregar a la cotización'}</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {results.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="w-full text-left px-4 py-3 hover:bg-accent/5 transition-colors group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-text-muted bg-surface-alt px-1.5 py-0.5 rounded">
                          {item.codigo}
                        </span>
                        <span className="text-[10px] text-text-muted uppercase truncate">
                          {item.categoria}
                        </span>
                      </div>
                      <p className="text-sm font-medium mt-1 group-hover:text-accent transition-colors">
                        {item.descripcion}
                      </p>
                      {item.subcategoria && (
                        <p className="text-xs text-text-muted mt-0.5">{item.subcategoria}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      {item.precio_desde > 0 ? (
                        <>
                          <p className="text-sm font-bold text-accent">{fmt(item.precio_desde, item.unidad)}</p>
                          <p className="text-[10px] text-text-muted">hasta {fmt(item.precio_hasta, item.unidad)}</p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-accent">{fmt(item.costo_directo, item.unidad)}</p>
                          <p className="text-[10px] text-text-muted">/{item.unidad}</p>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-4 mt-1.5 text-[10px] text-text-muted">
                    {item.precio_desde > 0 ? (
                      <>
                        <span>Desde: {fmt(item.precio_desde, item.unidad)}</span>
                        <span>Hasta: {fmt(item.precio_hasta, item.unidad)}</span>
                        <span className="text-accent font-medium">321</span>
                      </>
                    ) : (
                      <>
                        <span>Mat: {fmt(item.costo_materiales)}</span>
                        <span>M.O: {fmt(item.costo_mano_obra)}</span>
                        <span>Eq: {fmt(item.costo_equipo)}</span>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-border bg-surface-alt/50 text-[11px] text-text-muted">
          Rubros Referenciales · {results.length} resultados · Click en un rubro para agregarlo
        </div>
      </div>
    </div>
  )
}
