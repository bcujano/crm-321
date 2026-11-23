// Regalos propios de la página personal (doc 35 §15): mini apps que se abren en crm.321archlab.com/<slug>/regalo-<id>.
// Byron, 2026-10-28: «regalos en cada sección, con QR y botones… regalar mucho valor… con eso tener clientes a consultoría».
// Cada regalo pide registrarse (nombre y WhatsApp) y termina en el sistema que resuelve lo que encontró (nunca en una conversación
// gratis con Byron: con él se habla solo después de comprar, Byron 2026-10-28). Su «valor de referencia» sale del catálogo:
// el regalo es una parte real de un producto con precio (regla C). Si ese producto no está en el catálogo, el valor no se muestra.
import type { Idioma, ItemCatalogo } from './tipos'

export interface RegaloPropio {
  id: 'kit' | 'diagnostico' | 'whatsapp' | 'inversionistas' | 'mercado' | 'anteproyecto' | 'lanzamiento' | 'llamada' | 'arranque-obra' | 'credito-puente' | 'entrega' | 'preguntas'
  /** Sección de la página donde aparece la tarjeta. */
  seccion: string
  /** Fase del método donde se ofrece en la versión nueva (1 a 10; 11 = «Y en toda tu empresa»). */
  fase?: number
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
    id: 'kit', seccion: 'portada', fase: 2, de: 'INFORME_LOTE',
    titulo: { es: 'Kit de IA inmobiliaria', en: 'AI real estate kit' },
    bajada: { es: 'Siete herramientas para comprar, vender y analizar inmuebles con IA: calculadoras que hacen las cuentas por ti, prompts listos, mensajes que cierran y el informe completo de tu predio.', en: 'Seven tools to buy, sell and analyze property with AI: calculators that do the math for you, ready prompts, closing messages and the full report of your property.' },
    incluye: {
      es: ['Simulador de crédito hipotecario', 'Rentabilidad de un arriendo', 'Cuánto pagar por un predio', '15 prompts de IA inmobiliaria', '12 mensajes de WhatsApp que cierran', 'Diagnóstico de tu área comercial', 'Informe completo de tu predio (uno por persona)'],
      en: ['Mortgage simulator', 'Rental yield', 'How much to pay for land', '15 real estate AI prompts', '12 closing WhatsApp messages', 'Sales operation check-up', 'Full report of your property (one per person)'],
    },
    referencia: { es: () => 'Solo el informe completo de tu predio ya cuesta eso', en: () => 'The full property report alone costs that' },
  },
  {
    id: 'diagnostico', seccion: 'sistema', fase: 11, de: 'LEVANTAMIENTO',
    titulo: { es: 'Diagnóstico de tu área comercial', en: 'Sales operation check-up' },
    bajada: { es: '12 preguntas, 3 minutos. Sales con el puntaje de atención, seguimiento, datos y dirección, y qué arreglar primero.', en: '12 questions, 3 minutes. Get your score in response, follow-up, data and management, and what to fix first.' },
    incluye: { es: ['Puntaje por área', 'Tu punto más débil', 'El sistema que lo resuelve', 'Qué arreglar primero'], en: ['Score by area', 'Your weakest point', 'The system that fixes it', 'What to fix first'] },
    referencia: { es: (p) => `Es la primera parte del ${p}`, en: (p) => `It is the first part of the ${p}` },
  },
  {
    id: 'whatsapp', seccion: 'modulos', fase: 6, de: 'SEGUIMIENTOS',
    titulo: { es: '12 mensajes de seguimiento por WhatsApp', en: '12 WhatsApp follow-up messages' },
    bajada: { es: 'Los mensajes para cada momento de la venta: primer contacto, después de cotizar, cuando no responde y para reactivar. Listos para copiar.', en: 'Messages for every moment of the sale: first contact, after quoting, no reply and reactivation. Ready to copy.' },
    incluye: { es: ['12 mensajes por etapa', 'Cuándo mandar cada uno', 'Botón para copiar', 'Versión para imprimir'], en: ['12 messages by stage', 'When to send each one', 'Copy button', 'Printable version'] },
    referencia: { es: (p) => `Son las secuencias del módulo ${p}`, en: (p) => `These are the sequences of the ${p} module` },
  },
  // Guías del método (doc 35 §29): una por fase, con su contenido en regalos-guias.ts. Sin producto del catálogo no muestran valor.
  {
    id: 'inversionistas', seccion: 'fase-1', fase: 1, de: 'PITCH_SITE',
    titulo: { es: 'Guion para presentar tu proyecto a inversionistas', en: 'Script to pitch your project to investors' },
    bajada: { es: 'Las 10 láminas que no pueden faltar, las preguntas que siempre hacen y los errores que los espantan. Para tu ronda de fondeo.', en: 'The 10 slides you need, the questions they always ask and the mistakes that scare them off. For your funding round.' },
    incluye: { es: ['Las 10 láminas de la presentación', '10 preguntas que siempre hacen', '6 errores que espantan inversionistas', 'Lista para imprimir'], en: ['The 10 pitch slides', '10 questions they always ask', '6 mistakes that scare investors', 'Printable checklist'] },
    referencia: { es: (p) => `Es la estructura del ${p}`, en: (p) => `It is the structure of the ${p}` },
  },
  {
    id: 'mercado', seccion: 'fase-3', fase: 3, de: 'INMO_MERCADO',
    titulo: { es: '20 prompts para tu estudio de mercado inmobiliario', en: '20 prompts for your real estate market study' },
    bajada: { es: 'Del precio por m² de la zona al comprador, la competencia, el mix de unidades y el ritmo de venta. Listos para copiar en ChatGPT, Claude o Gemini.', en: 'From price per m² to the buyer, competition, unit mix and sales pace. Ready to paste into ChatGPT, Claude or Gemini.' },
    incluye: { es: ['20 prompts en orden de uso', 'Precio por m² y competencia', 'Comprador, producto y mix', 'Resumen para inversionistas y banco'], en: ['20 prompts in order of use', 'Price per m² and competition', 'Buyer, product and mix', 'Summary for investors and banks'] },
    referencia: { es: (p) => `Es el método del módulo ${p}`, en: (p) => `It is the method of the ${p} module` },
  },
  {
    id: 'anteproyecto', seccion: 'fase-4', fase: 4, de: '',
    titulo: { es: 'Lista de control del anteproyecto', en: 'Preliminary design checklist' },
    bajada: { es: 'Las 15 cosas que tu anteproyecto debe tener antes de mostrarlo a compradores, inversionistas o al municipio.', en: 'The 15 things your preliminary design must have before showing it to buyers, investors or the city.' },
    incluye: { es: ['15 puntos para revisar', 'Norma, áreas y estacionamientos', 'Presupuesto y precio preliminares', 'Para marcar e imprimir'], en: ['15 points to check', 'Zoning, areas and parking', 'Preliminary budget and price', 'To tick and print'] },
    referencia: { es: (p) => p, en: (p) => p },
  },
  {
    id: 'lanzamiento', seccion: 'fase-5', fase: 5, de: 'MARKETING',
    titulo: { es: 'Plan de lanzamiento en 30 días + 30 ideas de contenido', en: '30-day launch plan + 30 content ideas' },
    bajada: { es: 'Cómo lanzar el proyecto y medir la demanda real antes de construir, y 30 ideas de contenido para tus redes durante la preventa.', en: 'How to launch the project and measure real demand before building, and 30 content ideas for your socials during pre-sale.' },
    incluye: { es: ['Plan día por día, del día 1 al 30', 'Qué medir cada semana', '30 ideas de contenido', 'Para copiar y marcar'], en: ['Day-by-day plan, day 1 to 30', 'What to measure each week', '30 content ideas', 'To copy and tick'] },
    referencia: { es: (p) => `Es el arranque del módulo ${p}`, en: (p) => `It is the kickoff of the ${p} module` },
  },
  {
    id: 'llamada', seccion: 'fase-6', fase: 6, de: 'LLAMADAS',
    titulo: { es: 'Guion de llamada para la preventa en planos', en: 'Off-plan pre-sale call script' },
    bajada: { es: 'Qué decir en cada paso de la llamada, del saludo a la cita, y cómo responder las seis objeciones que más se repiten.', en: 'What to say at every step of the call, from hello to the appointment, and how to answer the six most common objections.' },
    incluye: { es: ['Guion en 8 pasos', '6 objeciones con su respuesta', 'Botón para copiar', 'Para imprimir'], en: ['8-step script', '6 objections with answers', 'Copy button', 'Printable'] },
    referencia: { es: (p) => `Es el guion que usa el módulo ${p}`, en: (p) => `It is the script used by the ${p} module` },
  },
  {
    id: 'arranque-obra', seccion: 'fase-7', fase: 7, de: '',
    titulo: { es: 'Lista de control para arrancar la obra', en: 'Construction start checklist' },
    bajada: { es: 'Permisos, contratos, seguros, presupuesto y lo que debe estar listo el primer día de obra.', en: 'Permits, contracts, insurance, budget and what must be ready on day one of construction.' },
    incluye: { es: ['12 puntos para revisar', 'Permisos y estudios', 'Contratos y seguros', 'Para marcar e imprimir'], en: ['12 points to check', 'Permits and studies', 'Contracts and insurance', 'To tick and print'] },
    referencia: { es: (p) => p, en: (p) => p },
  },
  {
    id: 'credito-puente', seccion: 'fase-8', fase: 8, de: '',
    titulo: { es: 'Lo que pide el banco para tu crédito puente', en: 'What the bank asks for your bridge loan' },
    bajada: { es: 'Los documentos que suele pedir un banco para financiar la construcción y las preguntas para comparar ofertas.', en: 'The documents a bank usually asks for to fund construction and the questions to compare offers.' },
    incluye: { es: ['10 documentos que suelen pedir', '5 preguntas para comparar bancos', 'Para marcar e imprimir'], en: ['10 documents usually requested', '5 questions to compare banks', 'To tick and print'] },
    referencia: { es: (p) => p, en: (p) => p },
  },
  {
    id: 'entrega', seccion: 'fase-10', fase: 10, de: 'DOCUMENTOS',
    titulo: { es: 'Lista de entrega y cierre + mensajes para tus compradores', en: 'Handover and closing checklist + buyer messages' },
    bajada: { es: 'Todo lo que debe estar listo para escriturar y entregar, y seis mensajes para mantener informados a tus compradores durante la obra.', en: 'Everything that must be ready to sign deeds and hand over, and six messages to keep buyers informed during construction.' },
    incluye: { es: ['11 puntos de entrega y cierre', '6 mensajes para compradores', 'Botón para copiar', 'Para imprimir'], en: ['11 handover and closing points', '6 buyer messages', 'Copy button', 'Printable'] },
    referencia: { es: (p) => `Son plantillas del módulo ${p}`, en: (p) => `These are templates from the ${p} module` },
  },
  // Regalo de la oferta PREGUNTAS (línea «Socios de proyecto», «Líneas y ofertas», dirección 2026-11-23). Sin fase ni sección de la
  // página: no aparece como tarjeta, solo se abre por su enlace (lo entrega el agente después de las preguntas de calificación).
  {
    id: 'preguntas', seccion: 'socios', de: '',
    titulo: { es: 'Las preguntas antes de poner tu dinero con un desarrollador', en: 'Questions before putting your money with a developer' },
    bajada: { es: 'Lo que tienes que preguntar y ver por escrito sobre el proyecto, el desarrollador y tu dinero, y las señales para no entrar.', en: 'What to ask and get in writing about the project, the developer and your money, and the warning signs.' },
    incluye: { es: ['Sobre el proyecto', 'Sobre el desarrollador', 'Sobre tu dinero', 'Señales para no entrar'], en: ['About the project', 'About the developer', 'About your money', 'Warning signs'] },
    referencia: { es: () => '', en: () => '' },
  },
]

/** Suma de los valores de referencia de los regalos que tienen producto en el catálogo (solo cuentas sobre el catálogo, regla C). */
export function valorTotalRegalos(catalogo: ItemCatalogo[]) {
  return REGALOS.reduce((s, r) => s + (valorRegalo(r, catalogo)?.precio || 0), 0)
}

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
