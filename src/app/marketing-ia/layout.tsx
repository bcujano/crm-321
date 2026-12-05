// /marketing-ia (y los accesos viejos /ads-manager, /post-pro, /contenido-ia que redirigen aquí) comparten la barra lateral derecha.
import { ConBarraLateral } from '@/components/marketing/BarraLateralMarketing'

export default function MarketingIALayout({ children }: { children: React.ReactNode }) {
  return <ConBarraLateral>{children}</ConBarraLateral>
}
