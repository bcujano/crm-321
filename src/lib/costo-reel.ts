// Estimación del costo de un reel del Estudio ANTES de crearlo, y los topes. (Byron, 2026-10-23: «es importante controlarlo».)
// El costo real de cada reel se mide en el motor (tokens de texto, segundos de voz y minutos de render) y queda en la pieza y en el gasto de IA del mes.
// Los precios cambian: están aquí como constantes revisables; el cómputo de render depende de dónde corra (GitHub Actions fuera del cupo gratis ≈ US$ 0,008/min).

export const NIVELES = {
  basico: { nombre: 'Básico', voz: 0.55, llamadas: 1, nucleoPorSeg: 3, textoBase: 0.02, textoPorSeg: 0.0004 },
  estandar: { nombre: 'Estándar', voz: 0.65, llamadas: 4, nucleoPorSeg: 3.5, textoBase: 0.09, textoPorSeg: 0.001 },
  avanzado: { nombre: 'Avanzado', voz: 0.7, llamadas: 7, nucleoPorSeg: 4.5, textoBase: 0.12, textoPorSeg: 0.002 },
  cortometraje: { nombre: 'Cortometraje', voz: 0.7, llamadas: 7, nucleoPorSeg: 5, textoBase: 0.2, textoPorSeg: 0.003 },
} as const
export type Nivel = keyof typeof NIVELES

const PRECIO_VOZ_SALIDA = 10                          // US$ por millón de tokens de audio (≈ 25 por segundo)
const USD_POR_MIN_CPU = 0.008                         // minuto de ejecutor de GitHub Actions (Linux) fuera del cupo gratis
const NUCLEOS_EJECUTOR = 2                            // núcleos del ejecutor de GitHub: el render se reparte entre ellos

/** Modelo de IA que escribe el guion y (en HyperFrames) arma el video. Precios por millón de tokens de la documentación de Anthropic (2026-10): Haiku 5.5 US$ 0,10/0,50 · Sonnet 5.5 US$ 2/10 · Opus 5.5 US$ 4/20.
 *  `factor` = precio de salida relativo a Sonnet (el texto del reel es casi todo salida). El costo base de Sonnet está MEDIDO; los otros dos son estimados a partir de los precios. */
export const MODELOS_IA = {
  haiku: { nombre: 'Económico · Claude Haiku 5.5', factor: 0.05 },
  sonnet: { nombre: 'Equilibrado · Claude Sonnet 5.5', factor: 1 },
  opus: { nombre: 'Máxima calidad · Claude Opus 5.5', factor: 2 },
} as const
export type ModeloIA = keyof typeof MODELOS_IA

export interface Estimado { texto: number; voz: number; render: number; ia: number; total: number; renderMin: number }

/** `nucleoPorSeg` = segundos de CPU por cada segundo de reel, MEDIDO el 2026-10-23 tras optimizar el dibujo (antes ≈ 128; 176 ms por cuadro a 24–30 cuadros/s). */
export function estimarCostoReel(duracionS: number, nivel: Nivel | string, modelo: ModeloIA | string = 'sonnet', motor: string = 'hyperframes'): Estimado {
  const n = NIVELES[(nivel as Nivel) in NIVELES ? (nivel as Nivel) : 'estandar']
  // Texto: MEDIDO el 2026-10-23 con la sala de guionistas (6 conceptos + editor + guion por actos + pulido): cortometraje de 60 s con gpt-5.5 = US$ 0,38.
  // HyperFrames (y Comparar) además hacen que el modelo componga el video: medido con Sonnet 5.5 en un reel de 40 s ≈ US$ 0,34 de texto en total.
  const conComposicion = ['hyperframes', 'comparar'].includes(motor)
  const base = conComposicion ? 0.05 + duracionS * 0.0075 : n.textoBase + duracionS * n.textoPorSeg
  const texto = base * (MODELOS_IA[(modelo as ModeloIA) in MODELOS_IA ? (modelo as ModeloIA) : 'sonnet'].factor)
  const voz = (duracionS * n.voz * 25 * PRECIO_VOZ_SALIDA) / 1e6
  const renderMin = (duracionS * n.nucleoPorSeg) / NUCLEOS_EJECUTOR / 60
  const render = renderMin * USD_POR_MIN_CPU
  const ia = texto + voz
  return { texto, voz, render, ia, total: ia + render, renderMin }
}

export const usd = (n: number) => `US$ ${n.toFixed(n < 0.1 ? 3 : 2).replace('.', ',')}`
export const minutos = (m: number) => (m < 1 ? 'menos de 1 min' : m < 90 ? `≈ ${Math.round(m)} min` : `≈ ${(m / 60).toFixed(1).replace('.', ',')} h`)

export const TOPE_POR_DEFECTO = { reel_usd: 2, mes_usd: 50 }
