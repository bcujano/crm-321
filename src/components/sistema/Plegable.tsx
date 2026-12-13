'use client'

// Un bloque largo y secundario que en el celular empieza cerrado (la landing pesaba ~20.000 px en pantalla de teléfono) y en pantalla grande empieza abierto.
// Quien quiere el detalle lo abre con un toque; nada se esconde para siempre ni se quita del código.
import { useEffect, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export default function Plegable({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(true)
  useEffect(() => { setAbierto(window.matchMedia('(min-width: 1024px)').matches) }, [])
  return (
    <div>
      <button type="button" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}
        className="mx-auto flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-text transition-colors hover:border-accent lg:hidden">
        {abierto ? 'Ocultar' : 'Ver'} {titulo}<ChevronDown size={16} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && <div className="mt-6 lg:mt-0">{children}</div>}
    </div>
  )
}
