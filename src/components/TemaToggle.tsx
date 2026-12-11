'use client'

// Interruptor claro/oscuro. La preferencia se guarda en el navegador; sin preferencia sigue la del sistema operativo.
// El script de layout.tsx pone la clase antes de pintar para que no parpadee.
import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function TemaToggle({ className = '' }: { className?: string }) {
  const [oscuro, setOscuro] = useState(false)
  useEffect(() => { setOscuro(document.documentElement.classList.contains('oscuro')) }, [])
  function alternar() {
    const nuevo = !document.documentElement.classList.contains('oscuro')
    document.documentElement.classList.toggle('oscuro', nuevo)
    try { localStorage.setItem('tema', nuevo ? 'oscuro' : 'claro') } catch { /* modo privado */ }
    setOscuro(nuevo)
  }
  return (
    <button type="button" onClick={alternar} aria-label={oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} title={oscuro ? 'Tema claro' : 'Tema oscuro'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-muted transition hover:border-accent hover:text-text ${className}`}>
      {oscuro ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}
