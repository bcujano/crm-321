'use client'

// Datos frescos sin castigar la base (Supabase gratis, Disk IO limitado, regla H): repite la carga cada minuto o más mientras la pestaña está a la vista y de inmediato al volver a ella.
import { useEffect, useRef } from 'react'

export function useVivo(cargar: () => void | Promise<unknown>, cadaMs = 60000) {
  const ref = useRef(cargar)
  ref.current = cargar
  useEffect(() => {
    const correr = () => { if (document.visibilityState === 'visible') Promise.resolve(ref.current()).catch(() => undefined) }
    const t = setInterval(correr, cadaMs)
    document.addEventListener('visibilitychange', correr)
    window.addEventListener('focus', correr)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', correr); window.removeEventListener('focus', correr) }
  }, [cadaMs])
}

/** Envuelve una carga periódica para que no corra con la pestaña oculta (otra pestaña, ventana minimizada): ahorra consultas a la
 *  base en equipos que dejan el sistema abierto todo el día. Al volver a la pestaña la siguiente vuelta del intervalo la pone al día. */
export const siVisible = (cargar: () => unknown) => () => {
  if (typeof document === 'undefined' || document.visibilityState === 'visible') void Promise.resolve(cargar()).catch(() => undefined)
}
