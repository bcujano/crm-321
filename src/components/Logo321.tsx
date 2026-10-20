'use client'

// Marca de 321 desde public/brand (ver LEEME.txt). 'completo' = logo con nombre (fondo claro, pantalla de acceso); 'emblema-oscuro' = solo el emblema en blanco para
// la barra lateral oscura. Si el archivo no está, se muestra el texto de siempre.
import { useState } from 'react'

export default function Logo321({ variante = 'completo', alto = 36, texto }: { variante?: 'completo' | 'emblema-oscuro'; alto?: number; texto: React.ReactNode }) {
  const [falla, setFalla] = useState(false)
  if (falla) return <>{texto}</>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={variante === 'emblema-oscuro' ? '/brand/emblema-321-blanco.png' : '/brand/logo-321.png'} alt="321 Soluciones Inmobiliarias" style={{ height: alto, width: 'auto' }} onError={() => setFalla(true)} />
}
