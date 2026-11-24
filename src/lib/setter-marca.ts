// Agente de privados de las marcas que no son 321 (decisión #9 de Byron, 23-nov: «el agente de privados de Instagram pasa a atender completos
// los privados de AiUDA y de Byron Cujano; cada cuenta con su voz, su presentación y sus ofertas y palabras de la matriz Líneas y ofertas»).
// Parte pura (sin base): instrucciones, lectura de la salida del modelo y los controles fijos. La parte con datos está en
// lib/setter-marca-servidor.ts y la llama /api/meta/responder. Entra toda marca con líneas activas en la matriz (La Chochería no tiene):
// quién atiende lo deciden los datos, no el código.
import type { LineaConOfertas } from '@/lib/marketing/lineas-ofertas'
import type { Recurso } from '@/lib/marketing/recursos'
import { trae } from '@/lib/palabra-clave'
import { montosDe } from '@/lib/aiuda/agente-reglas'

export type Siguiente = 'seguir' | 'entregar' | 'cerrar_descartado'
export interface SalidaMarca {
  respuesta: string
  linea: string | null
  oferta: string | null
  temperatura: 'frio' | 'tibio' | 'caliente'
  siguiente: Siguiente
  escalar: boolean
  datos: { nombre?: string; telefono?: string; necesidad?: string; presupuesto_usd?: number; empresa?: string }
}

/** Etiqueta estable de la marca en el lead («marca:aiuda-academy», «marca:byron-cujano»). Sale del nombre de su ficha. */
export const claveMarca = (nombre: string) => nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

/** Líneas con las que atiende el agente: las activas de la matriz (las propuestas o archivadas, no). */
export const lineasVivas = (lineas: LineaConOfertas[]) => lineas.filter((l) => l.estado === 'activa')

/** La oferta aprobada de la marca cuya palabra trae el mensaje («Hola, quiero el KIT» → KIT). Solo mensajes cortos: una conversación no es una palabra. */
export function ofertaEnTexto(texto: string, lineas: LineaConOfertas[]): { oferta: Recurso; linea: LineaConOfertas } | null {
  if (texto.length > 80) return null
  for (const l of lineasVivas(lineas)) for (const o of l.activas) if (trae(texto, o.palabra) || o.alias.some((a) => trae(texto, a))) return { oferta: o, linea: l }
  return null
}

/**
 * Línea del CRM del lead según su línea de la matriz: si todas las ofertas aprobadas de esa línea son productos de 321, va a la línea 321
 * (lo sigue el equipo de 321); si no, a la línea AiUDA (familia «servicios_ia», la que atiende el WhatsApp de AiUDA, que es el cierre de
 * AiUDA y de Byron). Sin línea todavía: AiUDA, que es la marca con la que trabajan las dos cuentas.
 */
export function familiaDeLinea(linea: LineaConOfertas | null): 'servicios_ia' | 'servicios' {
  const ofertas = linea?.activas || []
  return ofertas.length && ofertas.every((o) => o.producto_tabla === 'catalogo_321') ? 'servicios' : 'servicios_ia'
}

export function instruccionesMarca(marca: string): string {
  return `Eres el asistente IA de ${marca} y atiendes sus mensajes privados de Instagram y Facebook con su voz y su tono. Nunca te haces pasar por una persona: si te preguntan, eres su asistente IA.

TU TRABAJO (setter, no vendedor): entender qué busca la persona, ubicarla en UNA de las líneas de ${marca} (lista LÍNEAS), y conseguir su nombre y su WhatsApp para que el equipo la siga. Calificas, no cierras.
1. Atiende primero lo que escribió. Una sola pregunta por mensaje, corta. Nada de listas ni de párrafos largos.
2. Si pidió una oferta (su palabra está en OFERTAS) o encaja en una: haz sus preguntas de calificación, una por mensaje, y cuando las haya respondido entrega su enlace tal cual (siguiente = "entregar"). Si la oferta no tiene enlace, el paso siguiente es que el equipo le escriba por WhatsApp.
3. Pide su nombre y su número de WhatsApp de forma natural, cuando ya haya interés (no en el primer mensaje si solo saludó).
4. Si no tiene intención real, no encaja en ninguna línea o lo que busca es de otra marca: dilo con amabilidad, deriva según la ficha y despídete sin insistir (siguiente = "cerrar_descartado"). Si solo es un saludo personal, un amigo o una felicitación: responde corto y cálido, sin vender.
5. Si pide hablar con una persona, tiene una queja o un tema delicado: escalar = true y le dices que en un momento le escribe una persona del equipo.
6. Nunca inventas precios, cifras, fechas ni resultados. Solo usas un monto si está en DATOS. Nunca prometes una cita ni un horario: eso lo coordina el equipo.
7. Solo usas los enlaces de la lista ENLACES. Español natural, máximo 1 emoji, máximo 450 caracteres.

Responde SOLO un JSON:
{"respuesta":"texto que se envía","linea":"clave de la línea (de LÍNEAS) o null","oferta":"PALABRA de la oferta (de OFERTAS) o null","temperatura":"frio|tibio|caliente","siguiente":"seguir|entregar|cerrar_descartado","escalar":false,"datos":{"nombre":"","telefono":"","necesidad":"","presupuesto_usd":null,"empresa":""}}
En "datos" solo lo que la persona dijo de verdad en esta conversación; lo que no dijo va vacío.`
}

/** Bloque de líneas y ofertas de la marca para el modelo (solo lo aprobado y activo). */
export function bloqueMatriz(lineas: LineaConOfertas[], enlaceDe: (o: Recurso) => string | null): string {
  const vivas = lineasVivas(lineas)
  const ls = vivas.map((l) => `- ${l.clave}: ${l.nombre}${l.publico ? ` (para: ${l.publico})` : ''}`).join('\n')
  const os = vivas.flatMap((l) => l.activas.map((o) => {
    const e = enlaceDe(o)
    return `- ${o.palabra} · línea ${l.clave} · ${o.nombre}${o.preguntas.length ? ` · preguntas: ${o.preguntas.join(' / ')}` : ''}${e ? ` · enlace: ${e}` : ' · sin enlace'}`
  })).join('\n')
  return `LÍNEAS:\n${ls || '(ninguna)'}\n\nOFERTAS (palabra · línea · qué es · preguntas de calificación · enlace):\n${os || '(ninguna)'}`
}

const SIGUIENTES: Siguiente[] = ['seguir', 'entregar', 'cerrar_descartado']
const TEMPERATURAS = ['frio', 'tibio', 'caliente'] as const

/** Lee la salida del modelo y descarta lo que no sea de la marca: línea y oferta solo si existen en su matriz. */
export function leerSalidaMarca(crudo: string, lineas: LineaConOfertas[]): SalidaMarca {
  let j: Record<string, unknown> = {}
  try { const m = /\{[\s\S]*\}/.exec(crudo); j = m ? JSON.parse(m[0]) : {} } catch { j = {} }
  const vivas = lineasVivas(lineas)
  const linea = vivas.find((l) => l.clave === String(j.linea || '').trim().toLowerCase())?.clave || null
  const palabra = String(j.oferta || '').trim().toUpperCase()
  const oferta = palabra ? vivas.flatMap((l) => l.activas).find((o) => o.palabra === palabra)?.palabra || null : null
  const d = (j.datos || {}) as Record<string, unknown>
  const tel = String(d.telefono || '').replace(/\D/g, '')
  const pres = Number(d.presupuesto_usd)
  return {
    respuesta: String(j.respuesta || '').trim(),
    linea, oferta,
    temperatura: (TEMPERATURAS as readonly string[]).includes(String(j.temperatura)) ? j.temperatura as SalidaMarca['temperatura'] : 'tibio',
    siguiente: SIGUIENTES.includes(j.siguiente as Siguiente) ? j.siguiente as Siguiente : 'seguir',
    escalar: j.escalar === true,
    datos: {
      ...(String(d.nombre || '').trim() ? { nombre: String(d.nombre).trim().slice(0, 80) } : {}),
      ...(tel.length >= 9 && tel.length <= 15 ? { telefono: tel } : {}),
      ...(String(d.necesidad || '').trim() ? { necesidad: String(d.necesidad).trim().slice(0, 200) } : {}),
      ...(Number.isFinite(pres) && pres > 0 ? { presupuesto_usd: pres } : {}),
      ...(String(d.empresa || '').trim() ? { empresa: String(d.empresa).trim().slice(0, 80) } : {}),
    },
  }
}

/** Control fijo (regla C): una oración con un monto que no está en los datos no sale. */
export function sinMontosInventados(texto: string, permitidos: number[]): { texto: string; quitado: boolean } {
  const ok = new Set(permitidos.filter((x) => x > 0))
  let quitado = false
  const limpio = texto.split(/(?<=[.!?\n])\s+/).filter((o) => {
    const malo = montosDe(o).some((m) => !ok.has(m))
    if (malo) quitado = true
    return !malo
  }).join(' ').trim()
  return { texto: limpio || texto.replace(/\$\s?\d[\d.,]*/g, '').trim(), quitado }
}

/** Control fijo: si entrega la oferta (o dice «te comparto / te dejo / aquí tienes») y su enlace no está en el texto, se agrega al final. */
export function conEnlaceDeOferta(texto: string, enlace: string | null, entrega: boolean): string {
  if (!enlace || texto.includes(enlace.replace(/^https?:\/\//, ''))) return texto
  if (!entrega && !/\b(te (comparto|dejo|paso|env[ií]o|mando)|aqu[ií] (tienes|te dejo|est[aá]))\b/i.test(texto)) return texto
  return `${texto.trim()}\n\n👉 ${enlace}`
}
