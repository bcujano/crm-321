// Barra lateral derecha (estudio, plan de Claude y cola) en todas las pantallas de Marketing (dueño, 2026-12-05).
import { ConBarraLateral } from '@/components/marketing/BarraLateralMarketing'

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <ConBarraLateral>{children}</ConBarraLateral>
}
