'use client'

// Registro de los diseños de landings: id → componente (carga perezosa: el navegador solo baja el diseño que usa la página).
import dynamic from 'next/dynamic'
import type { KitLanding } from './kit'

export const COMPONENTES: Record<string, React.ComponentType<{ k: KitLanding }>> = {
  editorial: dynamic(() => import('./Editorial')),
  conversion: dynamic(() => import('./Conversion')),
  minimalista: dynamic(() => import('./Minimalista')),
  lujo: dynamic(() => import('./Lujo')),
  corporativo: dynamic(() => import('./Corporativo')),
  aurora: dynamic(() => import('./Aurora')),
  vibrante: dynamic(() => import('./Vibrante')),
  tecnologico: dynamic(() => import('./Tecnologico')),
  sereno: dynamic(() => import('./Sereno')),
  kraft: dynamic(() => import('./Kraft')),
}
