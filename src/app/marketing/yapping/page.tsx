'use client'

// MARKETING → YAPPING (Byron, 2026-11-19: «yapping también [su item], igual que animaciones y reels»). Puntos para hablar a cámara, teleprompter
// en el celular y la toma editada por tu PC, aquí mismo por aprobar. Diseño: docs/50-clipping-y-yapping.md §3 y §5.3.
import { useState } from 'react'
import { PageHeader } from '@/components/ui'
import { YappingPanel } from '../animaciones/YappingPanel'
import { EstadoEstudio } from '../animaciones/EstadoEstudio'
import { ReelsPanel } from '../animaciones/ReelsPanel'

export default function YappingPage() {
  const [refresco, setRefresco] = useState(0)
  return (
    <div>
      <PageHeader eyebrow="Marketing IA" title="Yapping" subtitle="Hablas a cámara con tus palabras: te damos ganchos y puntos para acordarte, los lees en el teleprompter del celular y tu PC edita la toma." />
      <div className="mb-6 grid gap-3 rounded-xl border border-border bg-white p-4">
        <EstadoEstudio />
        <YappingPanel creado={() => { setRefresco((x) => x + 1); requestAnimationFrame(() => document.getElementById('lista-yapping')?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }} />
      </div>
      <h2 id="lista-yapping" className="mb-3 text-sm font-semibold">Tus videos hablados</h2>
      <ReelsPanel refresco={refresco} origenes={['yapping']} vacio="Aún no hay videos hablados. Arma tus puntos, graba y dile al sistema el nombre del archivo." />
    </div>
  )
}
