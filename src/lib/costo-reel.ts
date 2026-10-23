// Estimación del costo de un reel del Estudio ANTES de crearlo, y los topes. (Byron, 2026-10-23: «es importante controlarlo».)
// El costo real de cada reel se mide en el motor (tokens de texto, segundos de voz y minutos de render) y queda en la pieza y en el gasto de IA del mes.
// Los precios cambian: están aquí como constantes revisables; el cómputo de render depende de dónde corra (GitHub Actions fuera del cupo gratis ≈ US$ 0,008/min).

export const NIVELES = {
  basico: { nombre: 'Básico', voz: 0.55, llamadas: 1, nucleoPorSeg: 3 },
  estandar: { nombre: 'Estándar', voz: 0.65, llamadas: 1, nucleoPorSeg: 3.5 },
  avanzado: { nombre: 'Avanzado', voz: 0.7, llamadas: 4, nucleoPorSeg: 4.5 },
  cortometraje: { nombre: 'Cortometraje', voz: 0.7, llamadas: 4, nucleoPorSeg: 5 },
} as const
export type Nivel = keyof typeof NIVELES

const PRECIO_TEXTO = { entrada: 3, salida: 15 }      // US$ por millón de tokens (el más caro de los dos modelos: estimación prudente)
const PRECIO_VOZ_SALIDA = 10                          // US$ por millón de tokens de audio (≈ 25 por segundo)
const USD_POR_MIN_CPU = 0.008                         // minuto de ejecutor de GitHub Actions (Linux) fuera del cupo gratis
const NUCLEOS_EJECUTOR = 2                            // núcleos del ejecutor de GitHub: el render se reparte entre ellos

export interface Estimado { texto: number; voz: number; render: number; ia: number; total: number; renderMin: number }

/** `nucleoPorSeg` = segundos de CPU por cada segundo de reel, MEDIDO el 2026-10-23 tras optimizar el dibujo (antes ≈ 128; 176 ms por cuadro a 24–30 cuadros/s). */
export function estimarCostoReel(duracionS: number, nivel: Nivel | string): Estimado {
  const n = NIVELES[(nivel as Nivel) in NIVELES ? (nivel as Nivel) : 'estandar']
  const tokIn = 3000 + 1500 * (n.llamadas - 1) + (n.llamadas > 1 ? 4000 * 3 : 0)
  const tokOut = (n.llamadas > 1 ? 2000 : 1500) + duracionS * 75
  const texto = (tokIn * PRECIO_TEXTO.entrada + tokOut * PRECIO_TEXTO.salida) / 1e6
  const voz = (duracionS * n.voz * 25 * PRECIO_VOZ_SALIDA) / 1e6
  const renderMin = (duracionS * n.nucleoPorSeg) / NUCLEOS_EJECUTOR / 60
  const render = renderMin * USD_POR_MIN_CPU
  const ia = texto + voz
  return { texto, voz, render, ia, total: ia + render, renderMin }
}

export const usd = (n: number) => `US$ ${n.toFixed(n < 0.1 ? 3 : 2).replace('.', ',')}`
export const minutos = (m: number) => (m < 1 ? 'menos de 1 min' : m < 90 ? `≈ ${Math.round(m)} min` : `≈ ${(m / 60).toFixed(1).replace('.', ',')} h`)

export const TOPE_POR_DEFECTO = { reel_usd: 2, mes_usd: 50 }
