'use client'

// Detalle de la cola del estudio: lista completa con acciones en lote (cada carta «Cola» de la barra lateral lleva aquí).
import { ColaGlobal } from '@/components/marketing/ColaGlobal'

export default function ColaPage() {
  return (
    <div className="grid gap-3">
      <h1 className="text-lg font-semibold text-text">Cola de producción</h1>
      <ColaGlobal />
    </div>
  )
}
