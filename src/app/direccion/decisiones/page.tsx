'use client'

// DIRECCIÓN → DECISIONES: la vista completa, con el historial de lo resuelto. El tablero es el mismo componente que se ve arriba de Hoy
// (components/direccion/TableroDecisiones.tsx).
import { PageHeader } from '@/components/ui'
import Ayuda from '@/components/Ayuda'
import TableroDecisiones from '@/components/direccion/TableroDecisiones'

export default function DecisionesPage() {
  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <PageHeader eyebrow="Dirección" title={<>Decisiones <Ayuda termino="decision_direccion" /></>} subtitle="Lo que te toca decidir o hacer. Toca Sí, No o Después." />
      <TableroDecisiones modo="completo" />
    </div>
  )
}
