// Reglas del seguimiento de clientes de IA (AiUDA), sin base ni red: qué paso toca, cuándo y con qué texto.
import { lineaDeLead } from '@/lib/clasificacion'
// Los textos, plantillas y tiempos viven en el Panel de Control (automatizaciones · «seguimiento_aiuda» · config, SQL 104), no aquí.

export interface PasoAiuda { dias: number; plantilla?: string; texto: string }
export interface PlantillaAiuda { nombre: string; texto: string; categoria?: string }
export interface HorarioAiuda { dias: number[]; desde: number; hasta: number }
export interface ConfigAiuda {
  horario?: HorarioAiuda
  pausa_tras_respuesta_dias?: number
  nutricion_dias?: number
  maximo_por_corrida?: number
  anfitrion?: string
  pasos?: PasoAiuda[]
  /** Pasos para quien no tiene propuesta (lead nuevo o frío). Si faltan, se usan `pasos`. */
  pasos_sin_propuesta?: PasoAiuda[]
  plantillas?: PlantillaAiuda[]
}

export interface LeadAiuda {
  id: string; nombre: string | null; telefono: string | null; stage: string; familia?: string | null
  no_contactar?: boolean | null; pausa_hasta?: string | null; es_prueba?: boolean | null
  cotizacion_numero?: string | null; cotizacion_fecha?: string | null; created_at: string; notas?: string | null
  tags?: string[] | null
}

/** Historia del lead en el número de AiUDA (sale de Actividad, metadata.canal = 'aiuda'). Fechas en milisegundos. */
export interface HistoriaAiuda { enviados: number; ultimoEnvio: number | null; ultimoInbound: number | null; ultimoFallo: number | null }

const DIA = 86400e3
const HORARIO_BASE: HorarioAiuda = { dias: [1, 2, 3, 4, 5, 6], desde: 9, hasta: 18 }

/** Cliente de la línea IA (AiUDA): su seguimiento sale por el número de AiUDA, nunca por el de 321. */
export const esLeadAiuda = (l: { familia?: string | null }) => lineaDeLead(l) === 'aiuda'

const capital = (p: string) => p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p
/** «VICTOR JOUVE · DKB courier» → «Victor». */
export const primerNombre = (nombre: string | null | undefined) => capital(String(nombre || '').split('·')[0].trim().split(/\s+/)[0] || '')
/** «VICTOR JOUVE · DKB courier» → «DKB courier» (CREATOR guarda la empresa después del «·»). */
export const empresaDe = (nombre: string | null | undefined) => String(nombre || '').split('·').slice(1).join('·').trim()
/** Último enlace de propuesta escrito en las notas («Propuesta: https://…»), sin los de prueba local. */
export function enlacePropuesta(notas: string | null | undefined) {
  const todos = [...String(notas || '').matchAll(/Propuesta:\s*(https?:\/\/\S+)/g)].map((m) => m[1]).filter((u) => !/localhost|127\.0\.0\.1/.test(u))
  return todos[todos.length - 1] || ''
}

export function variablesDeLead(l: LeadAiuda, marca: string): Record<string, string> {
  return { nombre: primerNombre(l.nombre) || 'hola', empresa: empresaDe(l.nombre) || 'tu empresa', propuesta: l.cotizacion_numero || '', enlace: enlacePropuesta(l.notas), marca }
}

/** {nombre} → valor; lo que falte queda vacío (nunca se inventa). */
export const rellenarTexto = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '').replace(/ {2,}/g, ' ').replace(/ ([.,?!])/g, '$1').trim()

/** ¿Es hora de escribir? Hora de Ecuador (UTC−5, sin horario de verano). */
export function dentroDeHorario(ahora: Date, h: HorarioAiuda = HORARIO_BASE) {
  const local = new Date(ahora.getTime() - 5 * 3600e3)
  const dia = local.getUTCDay() || 7, hora = local.getUTCHours()
  return h.dias.includes(dia) && hora >= h.desde && hora < h.hasta
}

export type Decision =
  | { toca: true; numero: number; paso: PasoAiuda; enVentana: boolean }
  | { toca: false; motivo: string; desde?: number }

/**
 * Qué toca para este lead ahora. Paso 1: `dias` después de la propuesta (o de su último mensaje). Pasos siguientes: `dias` después del último
 * toque o de su último mensaje. Terminados los pasos, nutrición cada `nutricion_dias` con el último paso, para siempre (nunca se suelta).
 */
export function decidir(l: LeadAiuda, h: HistoriaAiuda, cfg: ConfigAiuda, ahora: number): Decision {
  if (l.es_prueba) return { toca: false, motivo: 'lead de prueba' }
  if (l.no_contactar) return { toca: false, motivo: 'pidió no ser contactado' }
  // Alumno de Academy (etiqueta «academy»): su seguimiento lo lleva Academy (inscripción y pagos); este no le escribe para no duplicar.
  if ((l.tags || []).includes('academy')) return { toca: false, motivo: 'alumno de Academy: lo sigue Academy' }
  if (String(l.stage).startsWith('cerrado')) return { toca: false, motivo: `etapa ${l.stage}` }
  if (String(l.telefono || '').replace(/\D/g, '').length < 9) return { toca: false, motivo: 'sin teléfono' }
  if (l.pausa_hasta && new Date(l.pausa_hasta).getTime() > ahora) return { toca: false, motivo: 'en pausa', desde: new Date(l.pausa_hasta).getTime() }
  const pasos = (!l.cotizacion_numero && cfg.pasos_sin_propuesta?.length ? cfg.pasos_sin_propuesta : cfg.pasos) || []
  if (!pasos.length) return { toca: false, motivo: 'sin pasos configurados' }
  const pausa = (cfg.pausa_tras_respuesta_dias ?? 3) * DIA
  if (h.ultimoInbound && ahora - h.ultimoInbound < pausa) return { toca: false, motivo: 'respondió hace poco: lo atiende una persona', desde: h.ultimoInbound + pausa }
  if (h.ultimoFallo && ahora - h.ultimoFallo < DIA) return { toca: false, motivo: 'el último intento falló hace menos de un día', desde: h.ultimoFallo + DIA }
  const n = h.enviados
  const paso = pasos[Math.min(n, pasos.length - 1)]
  const dias = n < pasos.length ? paso.dias : (cfg.nutricion_dias ?? 30)
  const base = n === 0 ? new Date(l.cotizacion_fecha || l.created_at).getTime() : (h.ultimoEnvio || 0)
  const desde = Math.max(base, h.ultimoInbound || 0) + dias * DIA
  if (ahora < desde) return { toca: false, motivo: `paso ${n + 1} programado`, desde }
  const enVentana = !!h.ultimoInbound && ahora - h.ultimoInbound < DIA
  return { toca: true, numero: n + 1, paso, enVentana }
}
