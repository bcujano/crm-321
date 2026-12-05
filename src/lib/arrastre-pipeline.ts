// Cálculos puros del arrastre de tarjetas del Pipeline (sin DOM, para poder probarlos).

/** Tiempo que hay que mantener presionada una tarjeta con el dedo para levantarla; antes de eso, mover el dedo es desplazarse. */
export const MS_PRESIONAR = 350
/** Con ratón, la tarjeta se levanta al moverla más de estos píxeles (así un clic normal sigue abriendo la ficha). */
export const UMBRAL_RATON = 5
/** Con el dedo, si se mueve más de esto antes de levantar la tarjeta, la persona quería desplazar la pantalla: se cancela. */
export const TOLERANCIA_TACTIL = 10

/** ¿Se movió lo suficiente como para dejar de contar como un toque quieto? */
export const seMovio = (dx: number, dy: number, umbral: number) => Math.hypot(dx, dy) > umbral

/**
 * Velocidad de desplazamiento (px por cuadro) cuando el puntero está cerca de un borde del tablero.
 * Negativa cerca del inicio, positiva cerca del final, 0 en el medio; crece cuanto más cerca del borde.
 */
export function velocidadBorde(pos: number, inicio: number, fin: number, zona = 72, maxima = 18): number {
  if (fin - inicio < zona * 2) return 0
  if (pos < inicio + zona) return -Math.round(maxima * Math.min(1, (inicio + zona - pos) / zona))
  if (pos > fin - zona) return Math.round(maxima * Math.min(1, (pos - (fin - zona)) / zona))
  return 0
}
