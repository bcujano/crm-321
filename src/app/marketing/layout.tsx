// La cola de producción va arriba en todas las pantallas de Marketing (se ve qué hace el estudio y lo que espera, y se ordena desde ahí).
import { ColaGlobal } from '@/components/marketing/ColaGlobal'

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="mb-4 grid gap-2">
        <ColaGlobal />
      </div>
      {children}
    </>
  )
}
