'use client'

// MARKETING → REELS → HIGGSFIELD (solo plan Empresas). Patrón de Tech Montes: el grupo «Reels» se despliega en Motion graphics y Higgsfield; la sesión de la cuenta de Higgsfield
// se guarda en el sistema y el motor la pide en cada trabajo. Esta pantalla queda reservada hasta portar el estudio de Higgsfield (ver docs/handoff/suscripciones.md).
import Link from 'next/link'
import { Film } from 'lucide-react'
import { PageHeader } from '@/components/ui'

export default function HiggsfieldPage() {
  return (
    <div className="p-4 sm:p-6">
      <PageHeader eyebrow="Marketing · Reels" title="Higgsfield" subtitle="Reels con voz y escenas, e imágenes de nivel estudio, hechos con tu propia cuenta de Higgsfield." />
      <div className="rounded-2xl border border-border bg-white p-6">
        <p className="flex items-center gap-2 font-semibold text-text"><Film size={18} className="text-accent" />Disponible en el plan Empresas · próximamente aquí</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-text-muted">
          <li>Conectas la sesión de tu cuenta de Higgsfield una sola vez; el sistema la usa en cada trabajo.</li>
          <li>Pides un reel desde un texto y sale con escenas, voz y música, listo para aprobar.</li>
          <li>El costo es el plan de tu cuenta de Higgsfield: nada pasa por nuestras cuentas.</li>
        </ul>
        <p className="mt-4 text-sm text-text-muted">Mientras tanto, los reels con motion graphics ya funcionan en <Link className="text-accent underline" href="/marketing/animaciones">Motion graphics</Link>.</p>
      </div>
    </div>
  )
}
