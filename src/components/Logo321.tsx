'use client'

// Logo de 321 desde public/brand (ver LEEME.txt). Si el archivo todavía no está, muestra el texto de siempre.
import { useState } from 'react'

export default function Logo321({ variante = 'claro', alto = 36, texto }: { variante?: 'claro' | 'oscuro'; alto?: number; texto: React.ReactNode }) {
  const [falla, setFalla] = useState(false)
  if (falla) return <>{texto}</>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={variante === 'oscuro' ? '/brand/logo-321-blanco.png' : '/brand/logo-321.png'} alt="321 Soluciones Inmobiliarias" height={alto} style={{ height: alto, width: 'auto' }} onError={() => setFalla(true)} />
}
