'use client'

// MARKETING → CLIPPING (Byron, 2026-11-19: «clipping debe tener su item dentro de marketing… igual que animaciones y reels»).
// Pides los clips de un video largo propio y aquí mismo ves el pedido y cada clip con su ficha (por qué se eligió, qué se espera), por aprobar.
// Investigación y diseño: docs/50-clipping-y-yapping.md.
import { useState } from 'react'
import { PageHeader } from '@/components/ui'
import { ClipsVideoLargo } from '../animaciones/ClipsVideoLargo'
import { EstadoEstudio } from '../animaciones/EstadoEstudio'
import { ReelsPanel } from '../animaciones/ReelsPanel'

export default function ClippingPage() {
  const [refresco, setRefresco] = useState(0)
  return (
    <div>
      <PageHeader eyebrow="Marketing IA" title="Clipping" subtitle="Clips verticales de tus videos largos: tu PC transcribe, elige los tramos que se sostienen solos (con su cita y su fuente), corta silencios y muletillas, subtitula y cierra con tu palabra clave." />
      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        <EstadoEstudio />
        <ClipsVideoLargo creado={() => { setRefresco((x) => x + 1); requestAnimationFrame(() => document.getElementById('lista-clips')?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }} />
      </div>
      <h2 id="lista-clips" className="mb-3 text-sm font-semibold">Tus clips</h2>
      <ReelsPanel refresco={refresco} origenes={['largo', 'clip']} vacio="Aún no hay clips. Pide los de un video largo arriba." />
    </div>
  )
}
