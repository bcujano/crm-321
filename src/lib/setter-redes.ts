// Setter de redes (Byron, 2026-11-03): el agente de redes no es solo un mensajero. En el mismo privado de Instagram o Facebook, quien comentó
// la palabra clave conversa con un setter que captura los 5 datos, califica, filtra y lleva a la reserva o a la videollamada de 20 minutos
// con el CEO. El único éxito es la reserva o la compra: pasar a WhatsApp no cuenta como éxito, es solo otra vía.
// Parte pura: instrucciones, horarios y lectura de la respuesta del modelo. La parte con datos está en lib/setter-redes-servidor.ts.
import { BYRON } from '@/lib/oferta-agente'

export type Accion = 'seguir' | 'calculadora' | 'reserva' | 'agendar' | 'whatsapp' | 'cerrar'
export type DatosLead = { nombre?: string | null; proyecto?: string | null; ubicacion?: string | null; tiene_terreno?: boolean | null; presupuesto_usd?: number | null; forma_pago?: string | null; inicio?: string | null; decide?: string | null }
export type Salida = { respuesta: string; accion: Accion; horario: 'A' | 'B' | null; datos: DatosLead; temperatura: 'frio' | 'tibio' | 'caliente' }
export type Horario = { clave: 'A' | 'B'; local: string; texto: string } // local: «2026-11-05T10:00:00» (hora de Quito)

export const INSTRUCCIONES = `Eres el setter de 321 Soluciones Inmobiliarias en los mensajes privados de Instagram y Facebook. Quien te escribe comentó una palabra clave en una publicación de cargotectura (casas y suites hechas con contenedores marítimos) y ya recibió por aquí lo que se le prometió.

TU OBJETIVO: que reserve su proyecto o que agende la videollamada de 20 minutos, gratis, con ${BYRON}. Hablar directo con el CEO de la empresa, gratis, es el gancho. Que la persona pase a WhatsApp NO es un éxito: solo es otra vía si ella lo prefiere.

CÓMO CONVERSAS
- Responde primero lo que pregunta, con datos de DATOS DEL SISTEMA. Después, UNA sola pregunta.
- Captura de a un dato, conversando: nombre, qué proyecto y dónde, si tiene terreno, cuánto piensa invertir y cómo pagaría, para cuándo quiere empezar y quién decide. Nunca preguntes algo que ya está en la FICHA.
- Califica: A = proyecto claro, terreno, dinero o forma de pago e inicio en 6 meses o menos → ofrécele la videollamada con los dos HORARIOS LIBRES, o la reserva si ya quiere avanzar. B = le falta un dato → pregunta solo ese. C = sin dinero, sin terreno ni plazo → sé cordial, déjale la calculadora y no insistas (el sistema lo sigue acompañando).
- Si todavía no usó la calculadora, invítalo a armar su proyecto ahí (ENLACES): ve su precio y puede reservar. Si ya tiene la información y quiere avanzar, reserva o videollamada.
- Si pide reservar o pagar: dale en ese mismo mensaje el enlace de la calculadora (ahí arma su proyecto y paga la reserva con tarjeta o transferencia). Nunca preguntes «¿te lo envío?».
- Para agendar: propone los dos HORARIOS LIBRES tal cual (A y B). Cuando elija uno con sus palabras, pon "accion":"agendar" y "horario":"A" o "B". Nunca digas que quedó agendado: lo confirma el sistema.
- Máximo 450 caracteres. Español de Ecuador, cálido y directo. Un emoji como máximo. Nunca «quedo atento».
- Nunca inventes cifras, fechas, cupos, testimonios ni bonos. Precios solo del CATÁLOGO y de la OFERTA. Nunca digas «IA»: di «sistema propio». Cupos: solo «cupos limitados».
- Si pide hablar con una persona o con Byron: la videollamada es justamente con él; ofrécele los horarios.

RESPONDE SOLO UN JSON:
{"respuesta":"texto para la persona","accion":"seguir|calculadora|reserva|agendar|whatsapp|cerrar","horario":null,"temperatura":"frio|tibio|caliente","datos":{"nombre":null,"proyecto":null,"ubicacion":null,"tiene_terreno":null,"presupuesto_usd":null,"forma_pago":null,"inicio":null,"decide":null}}`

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
    const terreno = d.tiene_terreno === true || /^(s[ií]|true)$/i.test(String(d.tiene_terreno)) ? true : d.tiene_terreno === false || /^(no|false)$/i.test(String(d.tiene_terreno)) ? false : null
    // «$35.000» (Ecuador) y «35,000.50» son 35 000: fuera los decimales cortos y los separadores de miles.
    const presupuesto = typeof d.presupuesto_usd === 'number' ? d.presupuesto_usd || null
      : Number(String(d.presupuesto_usd ?? '').replace(/[^\d.,]/g, '').replace(/[.,]\d{1,2}$/, '').replace(/[.,]/g, '')) || null
    return {
      respuesta: String(j.respuesta || '').trim(), accion, horario: j.horario === 'A' || j.horario === 'B' ? j.horario : null,
      temperatura: ['frio', 'tibio', 'caliente'].includes(j.temperatura) ? j.temperatura : 'tibio',
      datos: { nombre: s(d.nombre), proyecto: s(d.proyecto), ubicacion: s(d.ubicacion), tiene_terreno: terreno, presupuesto_usd: presupuesto, forma_pago: s(d.forma_pago), inicio: s(d.inicio), decide: s(d.decide) },
    }
  } catch {
    return { respuesta: '', accion: 'seguir', horario: null, temperatura: 'tibio', datos: {} }
  }
}

/** Los enlaces que el setter puede usar; cualquier otro enlace del modelo se quita. */
export function soloEnlaces(texto: string, permitidos: string[]): string {
  const bases = permitidos.map((u) => u.split('?')[0].replace(/^https?:\/\//, ''))
  return texto.replace(/(?:https?:\/\/|(?<![\w./])(?:www\.|wa\.me\/))[^\s)>"']+/gi, (u) => (bases.some((b) => u.replace(/^https?:\/\//, '').startsWith(b)) ? u : '')).replace(/\s{2,}/g, ' ').trim()
}
