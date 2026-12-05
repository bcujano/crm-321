// Barra de progreso de una pieza que se está haciendo. Es un cálculo sobre el paso que informa el estudio (no un dato exacto):
// cada paso tiene su tramo y, dentro del tramo, avanza con el tiempo que lleva en ese paso, sin pasarse del siguiente. Sin paso conocido, devuelve null.
const PASOS: [RegExp, number, number][] = [   // [texto del paso, desde %, hasta %, ] y minutos esperados
  [/leyendo tus referencias/i, 4, 8],
  [/escribiendo el plan/i, 6, 14],
  [/imagen clave|creando (la|las) imagen/i, 14, 35],
  [/vocero a c[aá]mara/i, 20, 80],
  [/creando (el reel completo|los \d+ bloques)/i, 18, 82],
  [/animando/i, 38, 82],
  [/uniendo/i, 84, 90],
  [/mezclando/i, 90, 94],
  [/poniendo la marca/i, 94, 97],
  [/agregando los subt[ií]tulos/i, 97, 99],
]
const MINUTOS_DEL_PASO = 6

export function avancePieza(progreso?: string | null, desdeIso?: string | null, ahora: number = Date.now()): number | null {
  const texto = String(progreso || '')
  const paso = PASOS.find(([r]) => r.test(texto))
  if (!paso) return null
  const [, desde, hasta] = paso
  const min = desdeIso ? Math.max(0, (ahora - new Date(desdeIso).getTime()) / 60000) : 0
  const fraccion = 1 - Math.exp(-min / (MINUTOS_DEL_PASO / 2))   // sube rápido al principio y se frena antes de pasarse
  return Math.min(hasta - 1, Math.round(desde + (hasta - desde) * fraccion))
}
