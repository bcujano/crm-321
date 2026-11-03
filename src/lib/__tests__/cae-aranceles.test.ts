import { describe, expect, it } from 'vitest'
import { CONSTRUCTION_FEES } from '@/lib/cae-aranceles'

// Mínimos del Reglamento Nacional de Aranceles del CAE (PDF oficial, leído el 2026-11-02). Si alguien cambia una cifra, que falle aquí.
const OFICIAL: Record<string, number> = {
  direccion_tecnica: 0.05, administracion: 0.05, dir_admin: 0.10, dir_arq_const: 0.11, fiscalizacion: 0.04,
  avaluo: 0.002, peritaje: 0.005, presupuesto: 0.001, precios_unitarios: 0.005,
}

describe('aranceles del CAE', () => {
  it('cada honorario es el mínimo del reglamento', () => {
    for (const f of CONSTRUCTION_FEES) expect([f.key, f.pct]).toEqual([f.key, OFICIAL[f.key]])
  })
})
