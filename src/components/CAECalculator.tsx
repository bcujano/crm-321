'use client'

import { useState, useMemo } from 'react'
import { Calculator, X, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import {
  DESIGN_CATEGORIES,
  DESIGN_PHASES,
  CONSTRUCTION_FEES,
  REFERENCE_COST_M2,
  calculateDesignFee,
  calculateFullBreakdown,
} from '@/lib/cae-aranceles'

interface CAECalculatorProps {
  onClose: () => void
  onAddToQuote?: (items: { concepto: string; descripcion: string; precio: number }[]) => void
  defaultM2?: number
  defaultCost?: number
}

export function CAECalculator({ onClose, onAddToQuote, defaultM2, defaultCost }: CAECalculatorProps) {
  const [m2, setM2] = useState(defaultM2 || 0)
  const [category, setCategory] = useState<'A' | 'B' | 'C' | 'D'>('B')
  const [customCost, setCustomCost] = useState(defaultCost || 0)
  const [useCustomCost, setUseCustomCost] = useState(!!defaultCost)
  const [showPhases, setShowPhases] = useState(false)
  const [showConstruction, setShowConstruction] = useState(false)
  const [copied, setCopied] = useState(false)
  const [selectedFees, setSelectedFees] = useState<Set<string>>(new Set())

  const refCost = REFERENCE_COST_M2[category]
  const estimatedCost = useCustomCost ? customCost : m2 * refCost
  const breakdown = useMemo(() => calculateFullBreakdown(estimatedCost, category), [estimatedCost, category])

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const toggleFee = (key: string) => {
    setSelectedFees((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleAddToQuote = () => {
    if (!onAddToQuote) return
    const items: { concepto: string; descripcion: string; precio: number }[] = []

    // Always add design fee
    items.push({
      concepto: `Diseño Arquitectónico Cat. ${category}`,
      descripcion: `Honorario CAE sobre ${fmt(estimatedCost)} - ${DESIGN_CATEGORIES.find((c) => c.key === category)?.label}`,
      precio: breakdown.designFee,
    })

    // Add selected construction fees
    for (const fee of breakdown.constructionFees) {
      if (selectedFees.has(fee.key)) {
        items.push({
          concepto: fee.label,
          descripcion: `Honorario CAE - ${(CONSTRUCTION_FEES.find((f) => f.key === fee.key)?.pct ?? 0) * 100}% sobre ${fmt(estimatedCost)}`,
          precio: fee.amount,
        })
      }
    }

    onAddToQuote(items)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-[5vh]" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-border">
          <Calculator className="text-accent" size={20} />
          <h2 className="text-lg font-bold flex-1">Calculadora Aranceles CAE</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-alt transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Input section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-text-muted mb-1.5 block">Categoría del Proyecto</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'A' | 'B' | 'C' | 'D')}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30"
              >
                {DESIGN_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label} — {c.description.substring(0, 50)}...
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-text-muted mb-1.5 block">
                Metros Cuadrados
                <span className="text-accent ml-1">(Ref: ${refCost}/m²)</span>
              </label>
              <input
                type="number"
                value={m2 || ''}
                onChange={(e) => {
                  setM2(Number(e.target.value))
                  if (!useCustomCost) setCustomCost(0)
                }}
                placeholder="Ej: 150"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
          </div>

          {/* Custom cost toggle */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={useCustomCost}
                onChange={(e) => setUseCustomCost(e.target.checked)}
                className="rounded border-border text-accent focus:ring-accent"
              />
              Ingresar costo de obra manualmente
            </label>
            {useCustomCost && (
              <input
                type="number"
                value={customCost || ''}
                onChange={(e) => setCustomCost(Number(e.target.value))}
                placeholder="Costo total USD"
                className="flex-1 px-3 py-1.5 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            )}
          </div>

          {/* Results */}
          {estimatedCost > 0 && (
            <>
              {/* Summary card */}
              <div className="bg-gradient-to-br from-accent/5 to-accent/10 rounded-xl p-5 border border-accent/20">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-[10px] uppercase text-text-muted font-medium">Costo Estimado Obra</p>
                    <p className="text-lg font-bold mt-1">{fmt(estimatedCost)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-text-muted font-medium">Honorario Diseño</p>
                    <p className="text-lg font-bold text-accent mt-1">{fmt(breakdown.designFee)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-text-muted font-medium">% Efectivo</p>
                    <p className="text-lg font-bold mt-1">
                      {((breakdown.designFee / estimatedCost) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Phases breakdown */}
              <div>
                <button
                  onClick={() => setShowPhases(!showPhases)}
                  className="flex items-center gap-2 text-sm font-medium hover:text-accent transition-colors"
                >
                  {showPhases ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  Distribución por Fases del Diseño
                </button>
                {showPhases && (
                  <div className="mt-2 space-y-1">
                    {breakdown.phases.map((phase) => (
                      <div key={phase.label} className="flex justify-between items-center py-1.5 px-3 text-sm bg-surface-alt/50 rounded">
                        <span>{phase.label}</span>
                        <span className="font-medium">{fmt(phase.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Construction fees */}
              <div>
                <button
                  onClick={() => setShowConstruction(!showConstruction)}
                  className="flex items-center gap-2 text-sm font-medium hover:text-accent transition-colors"
                >
                  {showConstruction ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  Honorarios por Construcción / Servicios
                </button>
                {showConstruction && (
                  <div className="mt-2 space-y-1">
                    {breakdown.constructionFees.map((fee) => (
                      <div
                        key={fee.key}
                        className={`flex items-center gap-3 py-2 px-3 text-sm rounded cursor-pointer transition-colors ${
                          selectedFees.has(fee.key) ? 'bg-accent/10 border border-accent/30' : 'bg-surface-alt/50 hover:bg-surface-alt'
                        }`}
                        onClick={() => toggleFee(fee.key)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedFees.has(fee.key)}
                          readOnly
                          className="rounded border-border text-accent focus:ring-accent shrink-0"
                        />
                        <div className="flex-1">
                          <span className="font-medium">{fee.label}</span>
                          <span className="text-text-muted ml-2 text-xs">
                            ({(CONSTRUCTION_FEES.find((f) => f.key === fee.key)?.pct ?? 0) * 100}%)
                          </span>
                        </div>
                        <span className="font-bold shrink-0">{fmt(fee.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border flex items-center justify-between">
          <p className="text-[10px] text-text-muted">Fuente: Aranceles CAE · R.O. No. 446, 12 mayo 2011</p>
          <div className="flex gap-2">
            {onAddToQuote && estimatedCost > 0 && (
              <button
                onClick={handleAddToQuote}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors"
              >
                Agregar a Cotización
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
