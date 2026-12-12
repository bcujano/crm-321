// LANDING PÚBLICA DEL SISTEMA (donde empieza la venta). Recorrido por scroll con demostraciones del sistema en movimiento (datos de ejemplo rotulados).
// El contenido y los precios viven en components/sistema; los planes salen en vivo de Dirección → Planes.
import type { Metadata } from 'next'
import LandingSistema from '@/components/sistema/LandingSistema'

export const metadata: Metadata = {
  title: 'CRM con Super Agente IA para inmobiliarias | Gerentes de IA en cada área',
  description: 'Hecho por inmobiliarios, para inmobiliarios. Un Super Agente y gerentes de IA que consultan tus datos reales, mueven tu embudo y te dicen qué hacer hoy. Empieza con un demo gratis, sin tarjeta.',
}

export default function SistemaPage() {
  return <LandingSistema />
}
