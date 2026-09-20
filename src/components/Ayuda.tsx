'use client'

// Icono de ayuda: al pasar el cursor explica el término (qué es, de dónde sale el dato y cómo afecta).
import { useState } from 'react'
import { HelpCircle } from 'lucide-react'
import { GLOSARIO } from '@/lib/glosario'

export default function Ayuda({ termino, lado = 'derecha' }: { termino: string; lado?: 'derecha' | 'izquierda' }) {
  const [abierto, setAbierto] = useState(false)
  const t = GLOSARIO[termino]
  if (!t) return null
  return (
    <span className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-label={`Qué es ${t.titulo}`}
        className="text-text-muted hover:text-accent transition-colors">
        <HelpCircle size={13} />
      </button>
      {abierto && (
        <span className={`absolute z-50 top-5 ${lado === 'derecha' ? 'left-0' : 'right-0'} w-72 rounded-xl border border-border bg-white p-3 shadow-lg text-left`}>
          <span className="block text-xs font-semibold text-text">{t.titulo}</span>
          <span className="block text-xs text-text-muted mt-1.5 leading-relaxed">{t.que_es}</span>
          <span className="block text-[11px] text-text-muted mt-2"><b className="text-text">De dónde sale:</b> {t.de_donde}</span>
          {t.efecto && <span className="block text-[11px] text-text-muted mt-1"><b className="text-text">Cómo afecta:</b> {t.efecto}</span>}
          {t.ejemplo && <span className="block text-[11px] text-accent mt-1.5">Ejemplo: {t.ejemplo}</span>}
        </span>
      )}
    </span>
  )
}
