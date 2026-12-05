// /marketing-ia comparte la cola de producción con el resto de Marketing (la de /marketing/* viene de su propio layout).
import { ColaGlobal } from '@/components/marketing/ColaGlobal'

export default function MarketingIALayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="mb-4 grid gap-2"><ColaGlobal /></div>
      {children}
    </>
  )
}
