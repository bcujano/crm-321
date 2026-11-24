// Traído de montestechec (2026-11). En 321 el aviso de IA del primer mensaje ya lo pone lib/aviso-ia.ts; de aquí se usan el
// enmascarado y la detección de baja.
// Controles de datos personales del agente (LOPDP y norma SPDP-SPD-2026-0009-R), impuestos por código y no solo por el prompt.
// Parte pura: sin base ni red, para probarla sola. La lista de baja (servidor) está en ./exclusion.ts y el registro de cada respuesta
// de IA en ./registro-ia.ts.
//   1. Aviso de asistente virtual automático en el primer mensaje a cada contacto, con la oferta de hablar con una persona.
//   2. Pedido de baja («STOP», «BAJA», «no me escriban»…) → lista de exclusión única.
//   3. Enmascarar cédula, correo y teléfono antes de enviar un texto al proveedor de IA.
// Nunca se instruye ocultar que el asistente es automático: si alguien pregunta, se le dice la verdad.

/** Versión de las instrucciones del agente: se guarda con cada respuesta de IA para saber con qué reglas se escribió. */
export const VERSION_PROMPT_AGENTE = '321-2026-11-24'

// ───────── 1. Aviso de asistente virtual automático

/** Frase del primer mensaje: quién escribe y que puede pedir una persona. Sin «IA» ni «robot» (no asusta) pero sin ocultar nada. */
export function avisoAsistente(empresa: string): string {
  const quien = empresa.trim() ? `el asistente virtual automático de ${empresa.trim()}` : 'un asistente virtual automático'
  return `Hola, soy ${quien}. Si prefieres hablar con una persona del equipo, dímelo y te paso.`
}

/** ¿El texto ya dice que es un asistente virtual o automático? (el modelo a veces lo escribe con sus palabras). */
export function yaSePresenta(texto: string): boolean {
  return /asistente (virtual|autom[aá]tico)|mensaje autom[aá]tico|respuesta autom[aá]tica|soy un (asistente|sistema) autom/i.test(texto)
}

/** Saludos con los que suele empezar el modelo: se quitan al anteponer el aviso para no saludar dos veces. */
const SALUDO_INICIAL = /^\s*(¡\s*)?(hola|buen[oa]s? (d[ií]as?|tardes?|noches?)|qu[eé] tal|saludos)[^.!?\n]{0,40}[.!?,]?\s*/i

/**
 * Asegura el aviso en el primer mensaje de una conversación (o al reabrirla tras más de 24 h). Si el texto ya lo dice, queda igual.
 * Devuelve el texto final y si se agregó el aviso.
 */
export function conAviso(texto: string, empresa: string, esPrimero: boolean): { texto: string; agregado: boolean } {
  const t = String(texto || '').trim()
  if (!esPrimero || yaSePresenta(t)) return { texto: t, agregado: false }
  const resto = t.replace(SALUDO_INICIAL, '').trim()
  return { texto: resto ? `${avisoAsistente(empresa)}\n\n${resto.charAt(0).toUpperCase()}${resto.slice(1)}` : avisoAsistente(empresa), agregado: true }
}

/** ¿Pregunta de frente si habla con una persona o con un sistema? La respuesta debe ser la verdad (nunca se niega). */
export function preguntaSiEsPersona(texto: string): boolean {
  return /\b(eres|es usted|hablo con|estoy hablando con|me responde)\b[^?]{0,30}\b(persona|humano|humana|robot|bot|m[aá]quina|ia|inteligencia artificial|autom[aá]tic[oa]|asistente)\b/i.test(texto)
}

/** Respuesta veraz a «¿eres un robot?». Si la persona usó «IA» o «inteligencia artificial», se usan esas palabras. */
export function respuestaIdentidad(textoCliente: string, empresa: string): string {
  const ia = /\bia\b|inteligencia artificial/i.test(textoCliente)
  const nombre = empresa.trim() ? ` de ${empresa.trim()}` : ''
  return ia
    ? `Soy el asistente virtual${nombre}: un sistema automático con inteligencia artificial, no una persona. Si prefieres, te paso con alguien del equipo.`
    : `Soy el asistente virtual automático${nombre}, no una persona. Si prefieres, te paso con alguien del equipo.`
}

/** Si el agente dice o insinúa que es una persona («soy asesor», «no soy un bot»), esa frase no sale. */
export function fingePersona(texto: string): boolean {
  return /\bno soy (un |una )?(bot|robot|m[aá]quina|asistente virtual|sistema)\b|\bsoy (una )?persona (real|de verdad)\b|\bsoy (un |una )?(humano|humana)\b|\bsoy (el |la |tu |su )?asesora?\b/i.test(texto)
}

// ───────── 2. Pedido de baja

const normal = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * ¿La persona pide no recibir más mensajes? Palabras cortas solo cuando son el mensaje entero («STOP», «Baja», «Cancelar»),
 * para no confundir «¿hay baja de precio?» con un pedido de baja. Frases claras en cualquier parte del mensaje.
 */
export function esPedidoDeBaja(texto: string | null | undefined): boolean {
  if (!texto) return false
  const t = normal(String(texto)).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!t) return false
  if (/^(stop|baja|darme de baja|dar de baja|unsubscribe|cancelar suscripcion|desuscribir(me)?|no mas|no mas mensajes|basta|eliminar mis datos|borren mis datos)$/.test(t)) return true
  return /\bno (me )?(escriban|escribas|escriba|vuelvan a escribir|manden|envien|mandes|envies) (mas )?(mensajes|nada|informacion|publicidad)?\b|\bno (quiero|deseo) (recibir|que me (escriban|contacten|llamen))|\b(dejen|deja|dejar) de (escribirme|enviarme|mandarme|contactarme)|\b(sacarme|sacame|saquenme|quitenme|borrenme|eliminenme) de (la |su |tu )?(lista|base)|\b(darme|dame|denme|quiero darme) de baja\b|\bno me (contacten|contactes|llamen)\b|\b(borren|eliminen|supriman) mis datos\b/.test(t)
}

/** Respuesta a quien pide la baja: confirma y no vende nada. La escribe el sistema, no el modelo. */
export function respuestaBaja(empresa: string): string {
  return `Listo, no volverás a recibir mensajes${empresa.trim() ? ` de ${empresa.trim()}` : ''} por este medio. Si algún día quieres retomar, escríbenos y te atendemos.`
}

// ───────── 3. Enmascarar datos antes de la IA

/** Cédula o RUC de Ecuador (10 o 13 dígitos seguidos) y documentos con prefijo («C.I. 17xxxxxxxx»). */
const CEDULA = /\b(?:c\.?\s?i\.?|c[eé]dula|ruc|pasaporte)\s*[:#nº°.-]?\s*[A-Z0-9-]{6,15}\b|\b\d{10}(?:\d{3})?\b/gi
const CORREO = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
/** Teléfonos: +593 99 123 4567, 0991234567, (02) 234-5678, 099-123-4567. Al menos 7 dígitos con separadores opcionales. */
const TELEFONO = /(?<![\w@])\+?\(?\d{1,4}\)?(?:[\s.-]?\d){6,13}(?![\w@])/g

export interface Enmascarado { texto: string; cedulas: number; correos: number; telefonos: number }

/**
 * Reemplaza cédula, correo y teléfono por marcadores antes de mandar un texto al proveedor de IA. El agente no los necesita para
 * conversar: los datos reales ya quedan en la ficha (los guarda el sistema, no el modelo). Montos con «$» y fechas no se tocan.
 */
export function enmascarar(texto: string | null | undefined): Enmascarado {
  let t = String(texto || '')
  let cedulas = 0, correos = 0, telefonos = 0
  t = t.replace(CORREO, () => { correos++; return '[correo]' })
  t = t.replace(CEDULA, (m) => {
    // 09XXXXXXXX suelto es casi siempre un celular de Ecuador: se cuenta como teléfono (igual queda oculto).
    if (/^09\d{8}$/.test(m)) { telefonos++; return '[teléfono]' }
    cedulas++
    return /^\d+$/.test(m) ? '[cédula]' : `${m.match(/^[^\d:#nº°.-]*/)?.[0].trim() || 'documento'} [número]`
  })
  t = t.replace(TELEFONO, (m) => {
    const d = m.replace(/\D/g, '')
    // Montos, años y horas no son teléfonos: menos de 7 dígitos o precedido de «$» se deja.
    if (d.length < 7) return m
    telefonos++
    return '[teléfono]'
  })
  return { texto: t, cedulas, correos, telefonos }
}

/** Atajo: solo el texto enmascarado. */
export const sinDatosPersonales = (texto: string | null | undefined) => enmascarar(texto).texto

/** Un mensaje del historial que n8n manda al contexto (lo lee de la bandeja de conversaciones). */
export interface MensajeHistorial { rol?: string; texto?: string }

/**
 * Historial reciente de la conversación listo para el modelo: cada texto enmascarado, solo los mensajes de la persona y del asistente
 * (las notas internas no entran), los últimos `max` y cortados a `largo` caracteres. Lo que no es texto se descarta.
 */
export function historialSeguro(lista: unknown, max = 20, largo = 1000): { role: 'user' | 'assistant'; content: string }[] {
  if (!Array.isArray(lista)) return []
  return lista
    .filter((m): m is MensajeHistorial => !!m && typeof m === 'object')
    .map((m) => ({ rol: String(m.rol || ''), texto: typeof m.texto === 'string' ? m.texto.trim() : '' }))
    .filter((m) => m.texto && ['persona', 'asistente'].includes(m.rol))
    .slice(-max)
    .map((m) => ({ role: m.rol === 'persona' ? 'user' as const : 'assistant' as const, content: sinDatosPersonales(m.texto).slice(0, largo) }))
}

/** Enmascara los campos de texto de un objeto (ficha que va en el contexto del modelo). Las claves sensibles se quitan. */
export function fichaSegura<T extends Record<string, unknown>>(ficha: T): Partial<T> {
  const fuera = new Set(['cedula', 'cedula_ruc', 'telefono', 'email', 'correo', 'auth_user_id', 'token_publico', 'public_token'])
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(ficha)) {
    if (fuera.has(k)) continue
    out[k] = typeof v === 'string' ? sinDatosPersonales(v) : v
  }
  return out as Partial<T>
}
