// Por qué número sale un WhatsApp a un lead, según su línea (lib/clasificacion.ts → lineaDeLead). Regla dura: nunca se cruzan.
//   AiUDA → número de AiUDA (ACADEMY_WA_PHONE_ID), sin caer nunca a la plantilla general de 321; fuera de 24 h solo la plantilla propia de AiUDA.
//   321   → número de 321 (lo de siempre).
import { lineaDeLead } from '@/lib/clasificacion'

type Opciones = { phoneId?: string; token?: string; plantilla?: boolean; plantillaPropia?: { nombre: string; params: string[] } }

/** Opciones de `enviarWhatsApp` para este lead. `plantillaAiuda`: la plantilla de AiUDA que reemplaza a la de 321 fuera de las 24 h. */
export function opcionesDeLinea(l: { familia?: string | null } | null | undefined, o: Opciones = {}, plantillaAiuda?: { nombre: string; params: string[] }): Opciones {
  if (lineaDeLead(l) !== 'aiuda') return o
  return { phoneId: process.env.ACADEMY_WA_PHONE_ID || 'SIN_NUMERO_AIUDA', token: process.env.ACADEMY_WA_TOKEN || undefined, plantilla: false, ...(plantillaAiuda ? { plantillaPropia: plantillaAiuda } : {}) }
}
