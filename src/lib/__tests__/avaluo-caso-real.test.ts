// Caso real 1 de contraste: avalúo particular de un perito calificado (Quito, enero de 2019), edificio de 4 viviendas en Conocoto, propiedad horizontal.
// Aquí solo van CIFRAS del informe del perito (sin nombres ni documentos de las personas). Se comprueba que el motor reproduce su aritmética
// del método de costo y el valor de realización. NO comprueba el valor de mercado: para eso hacen falta más casos reales firmados.
import { describe, expect, it } from 'vitest'
import { CONFIG_POR_DEFECTO, metodoCosto, valorRealizacion } from '@/lib/avaluo'

const costoNuevo = { ...CONFIG_POR_DEFECTO.costo, metodo_depreciacion: 'ross_heidecke' as const }
const TERRENO_M2 = (110000 / 1286 + 40000 / 600 + 70000 / 670) / 3   // promedio simple de las 3 ofertas del perito: 85,5603 $/m²

describe('caso real 1 · reproduce la aritmética del perito', () => {
  it('el promedio de las 3 ofertas de terreno es 85,56 $/m²', () => expect(TERRENO_M2).toBeCloseTo(85.56, 2))

  it('terreno del lote entero: 654,50 m² → $55.999,20', () => {
    const r: any = metodoCosto({ metros_construccion: 0, metros_terreno: 654.5, edad: 0, estado: 1 }, { vrn_m2: 0, precio_m2_terreno: TERRENO_M2 }, costoNuevo)
    expect(r.valor_terreno).toBeCloseTo(55999.2, 0)
  })

  it('terreno de la vivienda 101 por su alícuota (17,2797 %) → $9.676,49', () => {
    const r: any = metodoCosto({ metros_construccion: 0, metros_terreno: 654.5, edad: 0, estado: 1 }, { vrn_m2: 0, precio_m2_terreno: TERRENO_M2, alicuota_pct: 17.2797 }, costoNuevo)
    expect(r.valor_terreno).toBeCloseTo(9676.49, 0)
  })

  it('vivienda 101 (119,083 m² a $947,10) nueva → $112.783,14 sin depreciación', () => {
    const r: any = metodoCosto({ metros_construccion: 119.083, metros_terreno: 0, edad: 0, estado: 1 }, { vrn_m2: 947.1, precio_m2_terreno: 0 }, costoNuevo)
    expect(r.valor_construccion).toBeCloseTo(112783.14, 0)
    expect(r.depreciacion_pct).toBe(0)
  })

  it('balcón 101 (3,76 m² a $568,26) → $2.136,65', () => {
    const r: any = metodoCosto({ metros_construccion: 3.76, metros_terreno: 0, edad: 0, estado: 1 }, { vrn_m2: 568.26, precio_m2_terreno: 0 }, costoNuevo)
    expect(r.valor_construccion).toBeCloseTo(2136.65, 0)
  })

  it('valor de realización con 5 %: $124.596,28 → $118.366,47', () => {
    expect(valorRealizacion(124596.28, 5, 'prueba')?.valor).toBe(118366.47)
  })
})
