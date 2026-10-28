// Regalos propios de la página personal (doc 35 §15): mini apps que se abren en crm.321archlab.com/<slug>/regalo-<id>.
// Byron, 2026-10-28: «regalos en cada sección, con QR y botones… regalar mucho valor… con eso tener clientes a consultoría».
// Cada regalo pide registrarse (nombre y WhatsApp) y termina en el sistema que resuelve lo que encontró (nunca en una conversación
// gratis con Byron: con él se habla solo después de comprar, Byron 2026-10-28). Su «valor de referencia» sale del catálogo:
// el regalo es una parte real de un producto con precio (regla C). Si ese producto no está en el catálogo, el valor no se muestra.
import type { Idioma, ItemCatalogo } from './tipos'

export interface RegaloPropio {
  id: 'kit' | 'diagnostico' | 'whatsapp'
  /** Sección de la página donde aparece la tarjeta. */
  seccion: string
  /** Producto del catálogo del que sale (su precio es la referencia de valor). */
  de: string
  titulo: Record<Idioma, string>
  bajada: Record<Idioma, string>
  incluye: Record<Idioma, string[]>
  referencia: Record<Idioma, (producto: string) => string>
}

export const REGALOS: RegaloPropio[] = [
  {
    // El regalo de bienvenida, frente al nombre (Byron: «un kit, mucha IA inmobiliaria… súper útil para el visitante»).
    id: 'kit', seccion: 'portada', de: 'INFORME_LOTE',
    titulo: { es: 'Kit de IA inmobiliaria', en: 'AI real estate kit' },
    bajada: { es: 'Siete herramientas para comprar, vender y analizar inmuebles con IA: calculadoras que hacen las cuentas por ti, prompts listos, mensajes que cierran y el informe completo de tu predio.', en: 'Seven tools to buy, sell and analyze property with AI: calculators that do the math for you, ready prompts, closing messages and the full report of your property.' },
    incluye: {
      es: ['Simulador de crédito hipotecario', 'Rentabilidad de un arriendo', 'Cuánto pagar por un terreno', '15 prompts de IA inmobiliaria', '12 mensajes de WhatsApp que cierran', 'Diagnóstico de tu área comercial', 'Informe completo de tu predio (uno por persona)'],
      en: ['Mortgage simulator', 'Rental yield', 'How much to pay for land', '15 real estate AI prompts', '12 closing WhatsApp messages', 'Sales operation check-up', 'Full report of your property (one per person)'],
    },
    referencia: { es: () => 'Solo el informe completo de tu predio ya cuesta eso', en: () => 'The full property report alone costs that' },
  },
  {
    id: 'diagnostico', seccion: 'sistema', de: 'LEVANTAMIENTO',
    titulo: { es: 'Diagnóstico de tu área comercial', en: 'Sales operation check-up' },
    bajada: { es: '12 preguntas, 3 minutos. Sales con el puntaje de atención, seguimiento, datos y dirección, y qué arreglar primero.', en: '12 questions, 3 minutes. Get your score in response, follow-up, data and management, and what to fix first.' },
    incluye: { es: ['Puntaje por área', 'Tu punto más débil', 'El sistema que lo resuelve', 'Qué arreglar primero'], en: ['Score by area', 'Your weakest point', 'The system that fixes it', 'What to fix first'] },
    referencia: { es: (p) => `Es la primera parte del ${p}`, en: (p) => `It is the first part of the ${p}` },
  },
  {
    id: 'whatsapp', seccion: 'modulos', de: 'SEGUIMIENTOS',
    titulo: { es: '12 mensajes de seguimiento por WhatsApp', en: '12 WhatsApp follow-up messages' },
    bajada: { es: 'Los mensajes para cada momento de la venta: primer contacto, después de cotizar, cuando no responde y para reactivar. Listos para copiar.', en: 'Messages for every moment of the sale: first contact, after quoting, no reply and reactivation. Ready to copy.' },
    incluye: { es: ['12 mensajes por etapa', 'Cuándo mandar cada uno', 'Botón para copiar', 'Versión para imprimir'], en: ['12 messages by stage', 'When to send each one', 'Copy button', 'Printable version'] },
    referencia: { es: (p) => `Son las secuencias del módulo ${p}`, en: (p) => `These are the sequences of the ${p} module` },
  },
]

export const regaloDeRuta = (ruta: string) => REGALOS.find((r) => `regalo-${r.id}` === ruta.toLowerCase()) || null

/** Valor de referencia: el precio de instalación del producto del que sale el regalo. Sin producto, no hay valor. */
export function valorRegalo(r: RegaloPropio, catalogo: ItemCatalogo[]) {
  const p = catalogo.find((x) => x.codigo === r.de)
  const precio = p ? p.precio_setup || Number(p.precio_unitario) || 0 : 0
  return p && precio > 0 ? { producto: p, precio } : null
}

/* ── Diagnóstico ── */
export type Area = 'atencion' | 'seguimiento' | 'datos' | 'direccion'
export const AREAS: Record<Area, { es: string; en: string; producto: string }> = {
  atencion: { es: 'Atención', en: 'Response', producto: 'IAGENTE_WA' },
  seguimiento: { es: 'Seguimiento', en: 'Follow-up', producto: 'CRM_OPERATIVO' },
  datos: { es: 'Datos de venta', en: 'Sales data', producto: 'CRM_BASICO' },
  direccion: { es: 'Dirección', en: 'Management', producto: 'CRM_GERENCIAL' },
}
export const PREGUNTAS: { area: Area; es: string; en: string }[] = [
  { area: 'atencion', es: '¿Respondes los WhatsApp en menos de 5 minutos, también de noche y los fines de semana?', en: 'Do you answer WhatsApp in under 5 minutes, also at night and on weekends?' },
  { area: 'atencion', es: '¿Cada conversación queda guardada con el nombre del cliente y lo que pidió?', en: 'Is every conversation saved with the client’s name and what they asked for?' },
  { area: 'atencion', es: '¿Varias personas pueden atender el mismo WhatsApp sin que se pierdan conversaciones?', en: 'Can several people handle the same WhatsApp without losing conversations?' },
  { area: 'seguimiento', es: '¿Cada cliente que no compró recibe un seguimiento programado?', en: 'Does every client who didn’t buy get a scheduled follow-up?' },
  { area: 'seguimiento', es: '¿Sabes cuántos clientes se enfriaron este mes por falta de respuesta?', en: 'Do you know how many clients went cold this month for lack of follow-up?' },
  { area: 'seguimiento', es: '¿Las cotizaciones salen el mismo día que te las piden?', en: 'Do quotes go out the same day they are requested?' },
  { area: 'datos', es: '¿Tienes en un solo lugar todos tus clientes con su etapa de venta?', en: 'Do you have all your clients and their sales stage in one place?' },
  { area: 'datos', es: '¿Sabes de qué red o anuncio llegó cada cliente?', en: 'Do you know which network or ad each client came from?' },
  { area: 'datos', es: '¿Puedes ver hoy cuánto vendiste este mes sin pedir un reporte?', en: 'Can you see today how much you sold this month without asking for a report?' },
  { area: 'direccion', es: '¿Te enteras de un problema el mismo día que pasa, sin que nadie te lo cuente?', en: 'Do you find out about a problem the same day it happens, without anyone telling you?' },
  { area: 'direccion', es: '¿El negocio sigue vendiendo si tú te ausentas una semana?', en: 'Does the business keep selling if you are away for a week?' },
  { area: 'direccion', es: '¿Decides precios y pauta con datos y no por intuición?', en: 'Do you set prices and ad spend with data rather than gut feeling?' },
]
/** Sí = 2, a medias = 1, no = 0. Cada área va de 0 a 100; el total es el promedio de las cuatro. */
export function calificarDiagnostico(respuestas: number[]) {
  const areas = (Object.keys(AREAS) as Area[]).map((a) => {
    const idx = PREGUNTAS.map((p, i) => (p.area === a ? i : -1)).filter((i) => i >= 0)
    const suma = idx.reduce((s, i) => s + Math.max(0, Math.min(2, respuestas[i] ?? 0)), 0)
    return { area: a, puntaje: Math.round((suma / (idx.length * 2)) * 100) }
  })
  const total = Math.round(areas.reduce((s, a) => s + a.puntaje, 0) / areas.length)
  // Lo más débil se arregla primero; con todo sobre 80, el siguiente salto es la dirección.
  const debil = total >= 80 ? areas.find((a) => a.area === 'direccion')! : [...areas].sort((a, b) => a.puntaje - b.puntaje)[0]
  return { areas, total, debil }
}

/* ── Mensajes de seguimiento ── */
export const MENSAJES: { etapa: Record<Idioma, string>; cuando: Record<Idioma, string>; es: string; en: string }[] = [
  { etapa: { es: 'Primer contacto', en: 'First contact' }, cuando: { es: 'En los primeros 5 minutos', en: 'Within 5 minutes' },
    es: 'Hola {nombre}, soy {tu nombre} de {empresa}. Vi que te interesa {producto}. Para mandarte lo que de verdad te sirve: ¿lo buscas para vivir o para invertir?', en: 'Hi {name}, I’m {your name} from {company}. I saw you’re interested in {product}. To send you what really fits: is it to live in or to invest?' },
  { etapa: { es: 'Primer contacto', en: 'First contact' }, cuando: { es: 'Si llegó por un anuncio', en: 'If they came from an ad' },
    es: 'Hola {nombre}, gracias por escribir. Te dejo las tres opciones que más piden en {zona}. ¿Cuál se acerca más a lo que buscas?', en: 'Hi {name}, thanks for writing. Here are the three most requested options in {area}. Which one is closest to what you need?' },
  { etapa: { es: 'Después de cotizar', en: 'After quoting' }, cuando: { es: 'El mismo día', en: 'Same day' },
    es: '{nombre}, aquí tienes la cotización. Lo que más pesa en el precio es {razón}. Si quieres, la revisamos juntos en 10 minutos por llamada. ¿Te queda hoy o mañana?', en: '{name}, here is the quote. What weighs most on the price is {reason}. We can go over it together in a 10-minute call. Today or tomorrow?' },
  { etapa: { es: 'Después de cotizar', en: 'After quoting' }, cuando: { es: 'A los 2 días', en: 'After 2 days' },
    es: 'Hola {nombre}, ¿pudiste ver la cotización? Muchas personas me preguntan por {duda frecuente}; te lo explico en un audio corto si te sirve.', en: 'Hi {name}, did you get to see the quote? Many people ask me about {common question}; I can explain it in a short voice note if it helps.' },
  { etapa: { es: 'No responde', en: 'No reply' }, cuando: { es: 'A los 3 días', en: 'After 3 days' },
    es: '{nombre}, no quiero llenarte de mensajes. Solo dime con un número: 1) sigue en pie, 2) más adelante, 3) ya no me interesa.', en: '{name}, I don’t want to flood you with messages. Just reply with a number: 1) still on, 2) later, 3) no longer interested.' },
  { etapa: { es: 'No responde', en: 'No reply' }, cuando: { es: 'A los 7 días', en: 'After 7 days' },
    es: 'Hola {nombre}, esta semana se separó una de las unidades que te mostré. Te aviso por si sigues buscando: quedan {n}.', en: 'Hi {name}, one of the units I showed you was reserved this week. Letting you know in case you’re still looking: {n} left.' },
  { etapa: { es: 'Visita', en: 'Visit' }, cuando: { es: 'El día antes', en: 'The day before' },
    es: '{nombre}, te confirmo la visita mañana a las {hora} en {lugar}. Te mando la ubicación. Si te surge algo, avísame y la movemos.', en: '{name}, confirming our visit tomorrow at {time} at {place}. Sending you the location. If something comes up, let me know and we’ll move it.' },
  { etapa: { es: 'Visita', en: 'Visit' }, cuando: { es: 'Después de la visita', en: 'After the visit' },
    es: 'Gracias por venir, {nombre}. ¿Qué fue lo que más te gustó y qué te dejó con dudas? Con eso te preparo la mejor opción.', en: 'Thanks for coming, {name}. What did you like most and what left you with doubts? With that I’ll prepare the best option for you.' },
  { etapa: { es: 'Cierre', en: 'Closing' }, cuando: { es: 'Cuando está decidiendo', en: 'When deciding' },
    es: '{nombre}, para separar tu unidad necesitamos {requisito}. Si lo hacemos esta semana mantienes el precio actual. ¿Te ayudo con el siguiente paso?', en: '{name}, to reserve your unit we need {requirement}. If we do it this week you keep the current price. Shall I help with the next step?' },
  { etapa: { es: 'Reactivar', en: 'Reactivate' }, cuando: { es: 'A los 30 días', en: 'After 30 days' },
    es: 'Hola {nombre}, hace un mes hablamos de {producto}. Salió algo nuevo que encaja con lo que buscabas. ¿Te lo muestro?', en: 'Hi {name}, a month ago we talked about {product}. Something new came up that fits what you were looking for. Shall I show you?' },
  { etapa: { es: 'Reactivar', en: 'Reactivate' }, cuando: { es: 'A los 90 días', en: 'After 90 days' },
    es: '{nombre}, ¿cómo va tu búsqueda? Si ya resolviste, me alegra. Si no, dime qué cambió y te ayudo desde ahí.', en: '{name}, how is your search going? If you already solved it, great. If not, tell me what changed and I’ll help from there.' },
  { etapa: { es: 'Después de la venta', en: 'After the sale' }, cuando: { es: 'Al mes de cerrar', en: 'A month after closing' },
    es: '{nombre}, ¿cómo te va con {producto}? Si conoces a alguien que esté buscando algo parecido, te agradezco si le pasas mi número.', en: '{name}, how is {product} going? If you know someone looking for something similar, I’d appreciate it if you passed on my number.' },
]
