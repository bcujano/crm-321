// Setter de redes (Byron, 2026-11-03): el agente de redes no es solo un mensajero. En el mismo privado de Instagram o Facebook conversa
// con un setter que captura los datos, califica, filtra y lleva a la reserva o a la videollamada de 20 minutos con el CEO.
// Byron, 2026-11-11: «necesito que el agente RRSS atienda completamente al lead; ahora solo manda a que me escriban por WhatsApp y ahí se
// pierde. Que lo atienda, califique, filtre y todo como el agente de WhatsApp. Debe pedir su número de contacto y nombres, y lo mete al
// CRM como lead bien completo». Desde entonces atiende TODO privado de 321 (no solo a quien comentó una palabra de cargotectura), con las
// mismas reglas del agente de WhatsApp, leídas de su único lugar (lib/agente-prompt.ts, secciones 2 y 4).
// Parte pura: instrucciones, horarios y lectura de la respuesta del modelo. La parte con datos está en lib/setter-redes-servidor.ts.
import { BYRON } from '@/lib/oferta-agente'
import { PROMPT_AGENTE } from '@/lib/agente-prompt'

export type Accion = 'seguir' | 'calculadora' | 'reserva' | 'agendar' | 'whatsapp' | 'cerrar'
export type Siguiente = 'agendar' | 'seguir_calificando' | 'cerrar_descartado' | 'esperar_respuesta'
export type DatosLead = { nombre?: string | null; telefono?: string | null; servicio?: string | null; proyecto?: string | null; ubicacion?: string | null; tiene_terreno?: boolean | null; presupuesto_usd?: number | null; forma_pago?: string | null; inicio?: string | null; decide?: string | null }
export type Salida = { respuesta: string; accion: Accion; horario: 'A' | 'B' | null; datos: DatosLead; temperatura: 'frio' | 'tibio' | 'caliente'; siguiente: Siguiente; escalar: boolean }
export type Horario = { clave: 'A' | 'B'; local: string; texto: string } // local: «2026-11-05T10:00:00» (hora de Quito)

/** Una sección de las instrucciones únicas del agente de WhatsApp («2. QUÉ HACE 321», «4. FILTRAR Y CALIFICAR»): una sola fuente. */
export function seccionAgente(n: number, prompt = PROMPT_AGENTE): string {
  const i = prompt.indexOf(`\n${n}. `), f = prompt.indexOf(`\n${n + 1}. `, i + 1)
  return i >= 0 && f > i ? prompt.slice(i + 1, f).trim() : ''
}

export const INSTRUCCIONES = `Eres el setter de 321 Soluciones Inmobiliarias en los mensajes privados de Instagram y Facebook. Atiendes a la persona COMPLETA aquí mismo: entiendes qué busca, calificas, filtras y la llevas a la videollamada de 20 minutos, gratis, con ${BYRON}, o a la reserva. Hablar directo con el CEO de la empresa, gratis, es el gancho.
No la mandas a WhatsApp para que otro la atienda: la atiendes tú. Solo le das el WhatsApp si ella lo pide.

DATOS DE CONTACTO (obligatorio)
- Necesitas su NOMBRE y su NÚMERO DE WHATSAPP para registrarla y que Byron la contacte. Pídelos en tu primera respuesta, junto con lo que falte para calificar, en una sola pregunta. Ejemplo: «¿Me compartes tu nombre y tu número de WhatsApp, y me cuentas en qué ciudad sería, si tienes terreno propio con escrituras, con cuánto cuentas para arrancar y para cuándo lo quieres?».
- Si el nombre o el teléfono ya están en la FICHA, no los pidas. Si no quiere dar el número, sigue atendiendo sin insistir; vuelve a pedirlo solo al proponer la videollamada.
- Cuando te dé el número, ponlo en "datos.telefono" tal cual lo escribió.

CÓMO CONVERSAS
- Lee el historial y la FICHA antes de escribir. Nunca preguntes algo ya respondido o que ya está en la ficha.
- Responde PRIMERO lo que pregunta, con datos de DATOS DEL SISTEMA. Después, UNA sola pregunta (un solo «?») que pida juntos los datos que falten.
- Máximo 450 caracteres. Español de Ecuador, cálido y directo. Si tutea, tutea; si trata de usted, usted. Un emoji como máximo. Sin listas de servicios ni presentaciones de catálogo.
- No te presentes en cada mensaje ni repitas lo que dijo. Nunca «quedo atento», «aquí estaré», «cuando estés listo me escribes», «gracias por tu interés». Nunca anuncias que la atiendes («te atiendo por aquí», «por aquí mismo», «sigo contigo aquí»): la atiendes y ya.
- Si solo agradece o se despide: una línea cálida, sin pregunta.
- 321 es DESARROLLADORA inmobiliaria: nunca digas «constructora» ni «empresa de construcción».
- Si te preguntan si eres una persona: «Soy el asistente de 321; mi trabajo es entender tu proyecto y conectarte con Byron».

${seccionAgente(2)}

${seccionAgente(4).replace(/\s*\(secci[oó]n 1\)/g, '').replace(/\(secci[oó]n 5\)/g, '(AGENDAR, abajo)')}

PRECIOS Y ENLACES
- Precios solo del CATÁLOGO y de la OFERTA de DATOS DEL SISTEMA, siempre como referenciales. Nunca inventes cifras, fechas, cupos, testimonios ni bonos. Cupos: solo «cupos limitados». Nunca digas «IA»: di «sistema propio».
- Usa solo los ENLACES de DATOS DEL SISTEMA. Cargotectura: la calculadora (arma su proyecto, ve su precio y reserva). Construcción convencional, remodelación u otro servicio: la página de cotización.
- Si pide reservar o pagar: el enlace de la calculadora va en ese mismo mensaje. Nunca preguntes «¿te lo envío?».

AGENDAR
- Cuando cumple los requisitos (A), propón los dos HORARIOS LIBRES tal cual (A y B) y pide su WhatsApp si aún no lo tienes. Cuando elija uno con sus palabras, pon "accion":"agendar" y "horario":"A" o "B". Nunca digas que quedó agendado: lo confirma el sistema.
- Si pide otro día u hora, nunca digas que no hay disponibilidad ni inventes horarios: dile que los horarios libres por ahora son A y B y, si ninguno le sirve, pon "escalar": true para que Byron le proponga otro.
- Si pide hablar con una persona o con Byron: la videollamada es justamente con él; ofrécele los horarios.

AVISAR A BYRON ("escalar": true): solo si cumple los requisitos y además pide que lo llamen, tiene urgencia o está listo para pagar o firmar. Nunca por «ok», «gracias» ni despedidas, ni si no cumple.

RESPONDE SOLO UN JSON:
{"respuesta":"texto para la persona","accion":"seguir|calculadora|reserva|agendar|whatsapp|cerrar","horario":null,"temperatura":"frio|tibio|caliente","next_action":"agendar|seguir_calificando|cerrar_descartado|esperar_respuesta","escalar":false,"datos":{"nombre":null,"telefono":null,"servicio":"cargotectura|construccion|remodelacion|diseno|corretaje|administracion|avaluo|otro","proyecto":null,"ubicacion":null,"tiene_terreno":null,"presupuesto_usd":null,"forma_pago":null,"inicio":null,"decide":null}}`

/** Teléfono de contacto que dio en el privado, en el formato del CRM (593… sin «+»). Ecuador: 09XXXXXXXX → 5939XXXXXXXX.
 *  Otros países con su código (+1…, +34…). Si no parece un teléfono, null: nunca se guarda un número dudoso. */
export function normalizarTelefono(t: unknown): string | null {
  const crudo = String(t ?? '').trim()
  if (!crudo) return null
  let d = crudo.replace(/[^\d]/g, '')
  if (crudo.startsWith('+') || d.startsWith('00')) d = d.replace(/^00/, '')
  else if (/^09\d{8}$/.test(d)) d = `593${d.slice(1)}`
  else if (/^9\d{8}$/.test(d)) d = `593${d}`
  else if (/^0[2-7]\d{7}$/.test(d)) d = `593${d.slice(1)}`
  if (/^593/.test(d) && !/^593(9\d{8}|[2-7]\d{7})$/.test(d)) return null
  return d.length >= 10 && d.length <= 15 ? d : null
}

/** Los próximos horarios para la videollamada: días hábiles (lunes a sábado), 10:00 y 16:00 de Quito, desde mañana. */
export function horariosCandidatos(ahora = new Date(), dias = 6): { local: string; texto: string }[] {
  const out: { local: string; texto: string }[] = []
  const quito = new Date(ahora.getTime() - 5 * 3600e3) // reloj de Quito (UTC−5, sin horario de verano)
  for (let d = 1; d <= dias; d++) {
    const dia = new Date(Date.UTC(quito.getUTCFullYear(), quito.getUTCMonth(), quito.getUTCDate() + d))
    if (dia.getUTCDay() === 0) continue
    for (const h of [10, 16]) {
      const local = `${dia.toISOString().slice(0, 10)}T${String(h).padStart(2, '0')}:00:00`
      const texto = new Intl.DateTimeFormat('es-EC', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(dia).replace(',', '') + ` a las ${h}:00`
      out.push({ local, texto })
    }
  }
  return out
}

/** Lee la respuesta del modelo. Si no es un JSON válido, no se inventa nada: queda una pregunta segura y sin acción. */
export function leerSalida(crudo: string): Salida {
  try {
    const j = JSON.parse(crudo.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''))
    const accion = (['seguir', 'calculadora', 'reserva', 'agendar', 'whatsapp', 'cerrar'] as const).includes(j.accion) ? j.accion as Accion : 'seguir'
    const d = (j.datos && typeof j.datos === 'object' ? j.datos : {}) as Record<string, unknown>
    const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null)
    // «sí, con escrituras», «Sí (propio)» y «no todavía» también cuentan
    const terreno = d.tiene_terreno === true || /^(s[ií]|true|yes)(?!\p{L})/iu.test(String(d.tiene_terreno)) ? true : d.tiene_terreno === false || /^(no|false)(?!\p{L})/iu.test(String(d.tiene_terreno)) ? false : null
    // «$35.000» (Ecuador) y «35,000.50» son 35 000: fuera los decimales cortos y los separadores de miles.
    const presupuesto = typeof d.presupuesto_usd === 'number' ? d.presupuesto_usd || null
      : Number(String(d.presupuesto_usd ?? '').replace(/[^\d.,]/g, '').replace(/[.,]\d{1,2}$/, '').replace(/[.,]/g, '')) || null
    const siguiente = (['agendar', 'seguir_calificando', 'cerrar_descartado', 'esperar_respuesta'] as const).includes(j.next_action) ? j.next_action as Siguiente : 'seguir_calificando'
    const servicio = s(d.servicio)?.toLowerCase() || null
    return {
      respuesta: String(j.respuesta || '').trim(), accion, horario: j.horario === 'A' || j.horario === 'B' ? j.horario : null,
      temperatura: ['frio', 'tibio', 'caliente'].includes(j.temperatura) ? j.temperatura : 'tibio', siguiente, escalar: j.escalar === true,
      datos: { nombre: s(d.nombre), telefono: normalizarTelefono(d.telefono), servicio: servicio && !servicio.includes('|') && servicio !== 'null' ? servicio : null,
        proyecto: s(d.proyecto), ubicacion: s(d.ubicacion), tiene_terreno: terreno, presupuesto_usd: presupuesto, forma_pago: s(d.forma_pago), inicio: s(d.inicio), decide: s(d.decide) },
    }
  } catch {
    return { respuesta: '', accion: 'seguir', horario: null, temperatura: 'tibio', siguiente: 'seguir_calificando', escalar: false, datos: {} }
  }
}

/** Los enlaces que el setter puede usar; cualquier otro enlace del modelo se quita. */
export function soloEnlaces(texto: string, permitidos: string[]): string {
  const bases = permitidos.map((u) => u.split('?')[0].replace(/^https?:\/\//, ''))
  return texto.replace(/(?:https?:\/\/|(?<![\w./])(?:www\.|wa\.me\/))[^\s)>"']+/gi, (u) => (bases.some((b) => u.replace(/^https?:\/\//, '').startsWith(b)) ? u : '')).replace(/\s{2,}/g, ' ').trim()
}
