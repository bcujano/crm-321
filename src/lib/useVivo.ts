'use client'

// Datos siempre frescos: repite la carga cada pocos segundos mientras la pestaña está a la vista y de inmediato al volver a ella.
import { useEffect, useRef } from 'react'

export function useVivo(cargar: () => void | Promise<unknown>, cadaMs = 20000) {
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
