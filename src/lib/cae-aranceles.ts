// =============================================
// ARANCELES CAE - Colegio de Arquitectos del Ecuador
// Fuente: R.O. No. 446, 12 mayo 2011
// =============================================

export interface CAEFeeRange {
  desde: number
  hasta: number | null // null = "en adelante"
  cat_a: { base: number; pct: number }
  cat_b: { base: number; pct: number }
  cat_c: { base: number; pct: number }
  cat_d: { base: number; pct: number }
}

export interface CAECategory {
  key: string
  label: string
  description: string
}

// ---- Categorías de Diseño ----
export const DESIGN_CATEGORIES: CAECategory[] = [
  { key: 'A', label: 'Categoría A', description: 'Vivienda de Interés Social Individual o Diseño de Programas Colectivos y Masivos' },
  { key: 'B', label: 'Categoría B', description: 'Vivienda individual/colectiva media, bodegas, comercios, oficinas, talleres, fábricas, construcciones escolares, instalaciones deportivas abiertas' },
  { key: 'C', label: 'Categoría C', description: 'Vivienda individual/colectiva de lujo, salas de espectáculos, bancos, hospitales, museos, edificios culturales, deportivas cubiertas' },
  { key: 'D', label: 'Categoría D', description: 'Diseño interior, monumentos, mausoleos, mobiliario urbano, trabajos de arte' },
]

// ---- Tabla de Honorarios por Diseño y Proyectos (Tabla No. 2) ----
// Cat A usa solo porcentaje plano. Cat B/C/D usa base + % sobre excedente.
export const DESIGN_FEE_TABLE: CAEFeeRange[] = [
  { desde: 0,         hasta: 20000,    cat_a: { base: 0, pct: 0.045 }, cat_b: { base: 0, pct: 0.050 },     cat_c: { base: 0, pct: 0.075 },     cat_d: { base: 0, pct: 0.085 } },
  { desde: 20001,     hasta: 40000,    cat_a: { base: 0, pct: 0.041 }, cat_b: { base: 1000, pct: 0.046 },  cat_c: { base: 1500, pct: 0.070 },  cat_d: { base: 1700, pct: 0.080 } },
  { desde: 40001,     hasta: 80000,    cat_a: { base: 0, pct: 0.037 }, cat_b: { base: 1840, pct: 0.042 },  cat_c: { base: 2800, pct: 0.065 },  cat_d: { base: 3200, pct: 0.075 } },
  { desde: 80001,     hasta: 120000,   cat_a: { base: 0, pct: 0.033 }, cat_b: { base: 3360, pct: 0.038 },  cat_c: { base: 5200, pct: 0.060 },  cat_d: { base: 6000, pct: 0.070 } },
  { desde: 120001,    hasta: 200000,   cat_a: { base: 0, pct: 0.029 }, cat_b: { base: 4560, pct: 0.034 },  cat_c: { base: 7200, pct: 0.055 },  cat_d: { base: 8400, pct: 0.065 } },
  { desde: 200001,    hasta: 500000,   cat_a: { base: 0, pct: 0.025 }, cat_b: { base: 6800, pct: 0.030 },  cat_c: { base: 11000, pct: 0.050 }, cat_d: { base: 13000, pct: 0.060 } },
  { desde: 500001,    hasta: 1000000,  cat_a: { base: 0, pct: 0.021 }, cat_b: { base: 15000, pct: 0.026 }, cat_c: { base: 25000, pct: 0.045 }, cat_d: { base: 30000, pct: 0.055 } },
  { desde: 1000001,   hasta: null,     cat_a: { base: 0, pct: 0.017 }, cat_b: { base: 26000, pct: 0.022 }, cat_c: { base: 45000, pct: 0.040 }, cat_d: { base: 55000, pct: 0.050 } },
]

// ---- Distribución por fases (% del honorario total) ----
export const DESIGN_PHASES = [
  { label: 'Estudios preliminares', pct: 0.05 },
  { label: 'Anteproyecto', pct: 0.30 },
  { label: 'Planos Arquitectónicos Definitivos', pct: 0.35 },
  { label: 'Planos de detalles', pct: 0.20 },
  { label: 'Especificaciones y presupuesto', pct: 0.10 },
]

// ---- Costo referencial por m² ----
export const REFERENCE_COST_M2: Record<string, number> = {
  A: 180,
  B: 250,
  C: 350,
  D: 350,
}

// ---- Honorarios por Construcción (Grupos 4, 5 y 6 del Reglamento Nacional de Aranceles del CAE, mínimos sin IVA) ----
// Verificado contra el PDF oficial el 2026-11-02 (cae.org.ec/wp-content/uploads/2024/08/REGLAMENTO-NACIONA-DE-ARANCELES.pdf):
// avalúo 2 x 1000, peritaje 5 x 1000, presupuesto 1 x 1000 y precios unitarios 5 x 1000 (Grupo 6 b, c, h, i). Antes decía 4, 7 y 3 por mil.
export const CONSTRUCTION_FEES = [
  { key: 'direccion_tecnica', label: 'Dirección Técnica', pct: 0.05, description: 'No requiere ser autor de planos' },
  { key: 'administracion', label: 'Administración de Construcción', pct: 0.05, description: 'No requiere ser autor de planos' },
  { key: 'dir_admin', label: 'Dirección Técnica + Administración', pct: 0.10, description: 'Suma de ambas responsabilidades' },
  { key: 'dir_arq_const', label: 'Dir. Arquitectónica + Construcción', pct: 0.11, description: 'Máxima responsabilidad' },
  { key: 'fiscalizacion', label: 'Fiscalización', pct: 0.04, description: 'No puede ser autor de planos' },
  { key: 'avaluo', label: 'Avalúo', pct: 0.002, description: '2 por mil del costo avaluado (sin levantamiento)' },
  { key: 'peritaje', label: 'Peritaje', pct: 0.005, description: '5 por mil del costo avaluado (sin levantamiento)' },
  { key: 'presupuesto', label: 'Presupuesto de obra', pct: 0.001, description: '1 por mil del costo de la obra' },
  { key: 'precios_unitarios', label: 'Análisis de precios unitarios', pct: 0.005, description: '5 por mil del presupuesto' },
]

// ---- Dirección Arquitectónica (Tabla No. 4) ----
export const DIR_ARQ_TABLE = [
  { desde: 0,       hasta: 20000,   pct_basica: 0.040, pct_excedente: 0.025 },
  { desde: 20001,   hasta: 40000,   pct_basica: 0.035, pct_excedente: 0.024 },
  { desde: 40001,   hasta: 80000,   pct_basica: 0.030, pct_excedente: 0.023 },
  { desde: 80001,   hasta: 120000,  pct_basica: 0.028, pct_excedente: 0.021 },
  { desde: 120001,  hasta: 200000,  pct_basica: 0.025, pct_excedente: 0.020 },
  { desde: 200001,  hasta: 500000,  pct_basica: 0.020, pct_excedente: 0.018 },
  { desde: 500001,  hasta: 1000000, pct_basica: 0.018, pct_excedente: 0.017 },
  { desde: 1000001, hasta: null,    pct_basica: 0.015, pct_excedente: 0.016 },
]

// ---- Recargos por Obras Existentes ----
export const EXISTING_WORK_SURCHARGES = [
  { key: 'A', label: 'Restauración, rehabilitación, remodelación de edificios modernos/antiguos', surcharge: 0.50 },
  { key: 'B', label: 'Restauración de edificios históricos, monumentos', surcharge: 1.00 },
]

// ---- Descuentos por Diseños Repetidos ----
export const REPEATED_DESIGN_DISCOUNTS = [
  { label: 'Primeras 5 unidades', units: '1-5', pct: 1.00 },
  { label: 'Siguientes 5 (6-10)', units: '6-10', pct: 0.50 },
  { label: 'Siguientes 10 (11-20)', units: '11-20', pct: 0.40 },
  { label: 'Siguientes 10 (21-30)', units: '21-30', pct: 0.20 },
  { label: 'Subsiguientes (31+)', units: '31+', pct: 0.10 },
]

// =============================================
// CALCULATORS
// =============================================

/**
 * Calculate design fee based on project cost and category
 */
export function calculateDesignFee(costOfWork: number, category: 'A' | 'B' | 'C' | 'D'): number {
  const catKey = `cat_${category.toLowerCase()}` as keyof Pick<CAEFeeRange, 'cat_a' | 'cat_b' | 'cat_c' | 'cat_d'>

  // Category A uses flat percentage
  if (category === 'A') {
    const range = DESIGN_FEE_TABLE.find(r =>
      costOfWork >= r.desde && (r.hasta === null || costOfWork <= r.hasta)
    )
    if (!range) return 0
    return costOfWork * range[catKey].pct
  }

  // Categories B, C, D use base + % on excess
  const range = DESIGN_FEE_TABLE.find(r =>
    costOfWork >= r.desde && (r.hasta === null || costOfWork <= r.hasta)
  )
  if (!range) return 0
  const cat = range[catKey]
  return cat.base + (costOfWork - range.desde + 1) * cat.pct
}

/**
 * Calculate construction management fee
 */
export function calculateConstructionFee(costOfWork: number, feeKey: string): number {
  const fee = CONSTRUCTION_FEES.find(f => f.key === feeKey)
  if (!fee) return 0
  return costOfWork * fee.pct
}

/**
 * Get the reference cost of a project by category and area
 */
export function estimateProjectCost(m2: number, category: 'A' | 'B' | 'C' | 'D'): number {
  return m2 * REFERENCE_COST_M2[category]
}

/**
 * Full fee breakdown for a project
 */
export interface FeeBreakdown {
  costOfWork: number
  category: string
  designFee: number
  phases: { label: string; amount: number }[]
  constructionFees: { label: string; amount: number; key: string }[]
}

export function calculateFullBreakdown(costOfWork: number, category: 'A' | 'B' | 'C' | 'D'): FeeBreakdown {
  const designFee = calculateDesignFee(costOfWork, category)

  return {
    costOfWork,
    category,
    designFee,
    phases: DESIGN_PHASES.map(p => ({
      label: p.label,
      amount: designFee * p.pct,
    })),
    constructionFees: CONSTRUCTION_FEES.map(f => ({
      label: f.label,
      amount: costOfWork * f.pct,
      key: f.key,
    })),
  }
}
