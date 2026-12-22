// Respuestas automáticas a comentarios y mensajes directos de varias marcas (Byron, 2026-10-28: «Byron Cujano, AiUDA y La Chochería,
// como pasa en 321»). Un solo lugar: la voz y los datos de cada marca viven en su ficha de la Biblioteca (`estudio_biblioteca` tipo
// `marca`, `contenido.redes`), nunca en n8n ni en el código. n8n solo recibe el evento de Meta y lo manda a `/api/meta/responder`.
// Ver docs/43-respuestas-redes-multimarca.md.
import type { SupabaseClient } from '@supabase/supabase-js'
import { palabraDelTexto, trae } from '@/lib/palabra-clave'
import { sinEnlacesDelProveedor } from '@/lib/enlace-propio'

export type Canal = 'FB_CMT' | 'IG_CMT' | 'FB_DM' | 'IG_DM'
export const CANALES: Canal[] = ['FB_CMT', 'IG_CMT', 'FB_DM', 'IG_DM']
export const esDM = (c: Canal) => c === 'FB_DM' || c === 'IG_DM'

export interface FichaRedes {
  activo: boolean
  pagina_id: string
  ig_id?: string
  ig_usuario?: string
  quien_habla: string          // «Eres Byron Cujano…»: quién responde y desde dónde
  que_hace: string             // qué vende o enseña la marca, en hechos
  tono: string
  cierre: string               // a dónde se lleva a la persona (WhatsApp, enlace, pedido por mensaje)
  enlaces: string[]            // únicos enlaces o números que la respuesta puede llevar (los demás se borran)
  derivar?: string             // cuándo y a qué otra marca se manda a la persona
  prohibido: string[]          // frases o temas que esta marca nunca dice
  ejemplos?: string[]          // respuestas buenas de referencia
  referente?: RespuestaReferente
}

/** Cuando acusan a la marca de que la obra de una publicación de REFERENTE no es suya (Byron, 2026-11-07: «sarcasmo y humor negro,
 *  que primero aprendan a leer»). Solo en comentarios públicos y solo en publicaciones marcadas como referente. */
export interface RespuestaReferente {
  activo: boolean
  tono: string                 // cómo responde (lo escribe Byron)
  ejemplos: string[]           // respuestas aprobadas; la primera sale si la IA no dice que es un referente
}

export interface MarcaRedes { id: string; nombre: string; empresa_id: string | null; redes: FichaRedes }

/** Las marcas con ficha de redes (activas o no). Si la base no contesta se reintenta una vez y, si sigue sin contestar, da error: una
 *  lista vacía haría creer que no hay marcas (caso 2026-11-10: n8n recibió «sin cuentas propias» y un comentario quedó sin atender). */
export async function marcasRedes(db: SupabaseClient, pausaMs = 500): Promise<MarcaRedes[]> {
  const leer = () => db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('tipo', 'marca').limit(100)
  let { data, error } = await leer()
  if (error) { await new Promise((r) => setTimeout(r, pausaMs)); ({ data, error } = await leer()) }
  if (error) throw new Error(`No se pudieron leer las marcas de Respuestas en redes: ${error.message}`)
  return (data || []).filter((m) => (m.contenido as { redes?: FichaRedes })?.redes?.pagina_id)
    .map((m) => ({ id: m.id, nombre: m.nombre, empresa_id: m.empresa_id ?? null, redes: (m.contenido as { redes: FichaRedes }).redes }))
}

/** La marca dueña de una cuenta: Meta manda en cada evento el id de la página (Facebook) o de la cuenta de Instagram. */
export const marcaDeCuenta = (marcas: MarcaRedes[], cuentaId: string) =>
  marcas.find((m) => m.redes.pagina_id === cuentaId || m.redes.ig_id === cuentaId) || null

/** Los ids propios (páginas e Instagram), para que n8n no responda a la marca misma ni a sus ecos. */
export function cuentasPropias(marcas: MarcaRedes[]) {
  return marcas.flatMap((m) => [m.redes.pagina_id, m.redes.ig_id, m.redes.ig_usuario].filter(Boolean) as string[])
}

// Reglas comunes a toda marca (las de 321 desde 2026-09; la voz de cada una va aparte)
const REGLAS = [
  'Escribes como una persona del equipo, no como un bot. Español ecuatoriano natural; espejeas el tono de quien escribe. Máximo 1 emoji.',
  'Las redes son la vitrina: das lo justo para generar interés y llevas a la persona al cierre de la marca. No propones visitas, llamadas ni reuniones.',
  'Varías la apertura. Prohibido empezar con «Hola» y prohibido: «Gracias por tu interés», «No dudes en contactarnos», «Estamos aquí para ayudarte», «Será un placer atenderte», «Quedo atento».',
  'No inventas precios, cifras, fechas, horarios, zonas ni promociones. Solo usas un dato si está en el texto de la publicación o en la ficha de la marca; si no lo tienes, llevas al cierre para darlo.',
  'Nunca contradices lo que dice la publicación. Nunca mencionas a la competencia. Nunca das números personales.',
  'Spam, ofensas, cuentas que ofrecen promoción o algo que no tiene que ver con la marca: respondes SOLO la palabra IGNORAR.',
  'Saludos, felicitaciones, solo emojis, etiquetas a amigos o bromas: una sola frase corta y cálida, sin vender, sin enlaces ni cierre.',
  'Comentario público: máximo 2 frases. Si preguntan precio y no está en la publicación, no digas que «depende»: di que se lo pasas por el cierre.',
  'Temas legales, quejas o reclamos: respondes con calma y llevas al cierre para que lo atienda una persona.',
  'Si la persona pide que le escriban, que la contacten o dice que es importante o urgente: empiezas con [AVISAR] y respondes solo que le escribes por mensaje directo (en un DM: que en un momento le responde una persona del equipo).',
]

export function mensajesIA(m: MarcaRedes, e: { canal: Canal; texto: string; nombre?: string; publicacion?: string }, otras: MarcaRedes[]) {
  const f = m.redes
  const dm = esDM(e.canal), max = dm ? 500 : 280
  const derivar = f.derivar ? `\nCUÁNDO DERIVAR: ${f.derivar}${otras.length ? ` (marcas hermanas: ${otras.map((o) => `${o.nombre}${o.redes.ig_usuario ? ` @${o.redes.ig_usuario}` : ''}`).join(', ')})` : ''}` : ''
  const sistema = `${f.quien_habla}\n\nLA MARCA: ${f.que_hace}\nTONO: ${f.tono}\nCIERRE: ${f.cierre}${derivar}\n\nREGLAS:\n${REGLAS.map((r, i) => `${i + 1}. ${r}`).join('\n')}` +
    (f.prohibido.length ? `\n\nESTA MARCA NUNCA DICE: ${f.prohibido.join(' · ')}` : '') +
    (f.ejemplos?.length ? `\n\nRESPUESTAS BUENAS DE REFERENCIA (no las copies):\n${f.ejemplos.map((x) => `- ${x}`).join('\n')}` : '') +
    (f.enlaces.length ? `\n\nÚNICOS ENLACES O NÚMEROS QUE PUEDES USAR: ${f.enlaces.join(' · ')}` : '\n\nNO pongas enlaces ni números.')
  const canal = dm ? 'Mensaje directo: ya están en el chat privado, no digas «escríbenos por interno».'
    : 'Comentario público en una publicación: respuesta corta; puedes invitar a escribir por mensaje directo o al cierre.'
  const usuario = `${e.nombre ? `Quien escribe: ${e.nombre}. ` : ''}${e.publicacion ? `TEXTO DE LA PUBLICACIÓN: «${e.publicacion.slice(0, 600)}». ` : ''}Canal: ${canal} Mensaje: «${e.texto.slice(0, 1000)}». Responde en máximo ${max} caracteres, completa.`
  return { max, mensajes: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }
}

const APERTURAS = /^\s*(¡\s*)?(hola|buen(os|as) (d[ií]as|tardes|noches))[\s!,.]*(\p{L}+[!,.]\s*)?/iu
const PROHIBIDAS = ['gracias por tu interés', 'gracias por tu interes', 'no dudes en contactarnos', 'estamos aquí para ayudarte', 'estamos aqui para ayudarte', 'será un placer atenderte', 'sera un placer atenderte', 'será un gusto atenderte', 'sera un gusto atenderte', 'quedo atento', 'quedamos atentos', 'el precio depende', 'el costo depende', 'depende de varios factores']
// Spam típico de cuentas que venden promoción (en inglés casi siempre): no se responde aunque la IA conteste
const SPAM = /(dm (us|me|your)|send (us )?(your )?pic|promot(e|ion|ing)|collab|ambassador|brand rep|check (my|our) (bio|page|profile)|follow (me|back)|free (followers|likes)|pulsa (el )?bot[oó]n|te (env[ií]o|mando|comparto) (la|el|mi) (gu[ií]a|ebook|training|masterclass)|(gu[ií]a|ebook) (gratis|gratuita)|send you (the|my|a|our|this) (free )?(masterclass|guide|ebook|training|template|resource|link|course)|(best|your) e-?mail( address)? (for me )?to send)/i
// También en inglés: «What's the best email address for me to send you the masterclass link?» (Byron Cujano, 2026-11-22)
// Respuesta en inglés: las marcas hablan en español (caso Byron Cujano, 2026-11-22: un bot escribió en inglés y la IA contestó en inglés).
// Cuenta palabras que solo existen en inglés contra palabras que solo existen en español; «Black Friday» o «link» sueltos no la vuelven inglés
const SOLO_INGLES = /(?<!\p{L})(the|you|your|we|we're|i'm|i|is|are|and|with|for|here|there|there's|thanks|thank|please|will|shortly|reply|send|need|what|right|now|this|that|our|from|someone|team|question|message|private|chat)(?!\p{L})/giu
const SOLO_ESPANOL = /(?<!\p{L})(el|la|los|las|de|del|que|y|en|por|para|con|tu|te|es|un|una|unos|unas|mensaje|gracias|aqu[ií]|escr[ií]benos|tienes|puedes|equipo|si|s[ií]|no|nuestro|nuestra)(?!\p{L})/giu
export const enIngles = (t: string) => { const en = (t.match(SOLO_INGLES) || []).length, es = (t.match(SOLO_ESPANOL) || []).length; return en >= 4 && en > es * 2 }
// Flujo automático de otra cuenta (la marca comentó en su video y su bot manda la guía): no es un cliente y contestarle arma un ida y
// vuelta entre bots (caso Byron Cujano, 2026-11-03). También el setter de otra cuenta que le pregunta a la marca por SU nicho o lo
// que vende para ofrecerle su servicio: un cliente habla de su caso, no del nicho de la marca
// Y el que le pregunta a la marca cómo capta sus clientes («estás captando propiedades por referidos, prospección en frío o anuncios?»,
// 321, 2026-11-16): prospecta para venderle su servicio
const BOT_AJENO = /(vi que comentaste|gracias por comentar|te paso el precio y c[oó]mo funciona|cu[aá]ntas personas trabajan contigo|d[oó]nde est[aá] tu negocio|aqu[ií] tienes (el|la|tu) (video|reel|gu[ií]a|ebook|enlace|link|recurso)|si no ves la opci[oó]n|toca (una de )?las (siguientes )?opciones|toca el bot[oó]n|(aqu[ií] )?te (paso|dejo|env[ií]o) (la|el|tu) (gu[ií]a|ebook|enlace|link|recurso)|cualquier duda que tengas,? aqu[ií] estoy|\bcomentaste\b|vi tu comentario|\bbot escribi[eé]ndote|no la automatizaci[oó]n|\bcomenta:?\s*[«"“']|(sobre|cu[aá]l es) tu nicho|qu[eé] (tipo de )?contenido est[aá]s (creando|haciendo|subiendo)|qu[eé] est[aá]s vendiendo (con|por|en) (ig|instagram)\b|(de )?qu[eé] rubro es tu (negocio|empresa|marca)|est[aá]s (captando|consiguiendo|generando|buscando) (propiedades|clientes|leads|prospectos)\b[^.?!]{0,40}\b(referidos|anuncios|fr[ií]o|org[aá]nico)|c[oó]mo est[aá]s (captando|consiguiendo|generando) (propiedades|clientes|leads|prospectos)|prospecci[oó]n en fr[ií]o|lo que (necesit[aá]s|necesitas|te hace falta|te falta) es un (sistema|embudo|m[eé]todo|proceso)\b|para potenciar tu \w+,? (hay|tienes|ten[eé]s) que|gracias por seguir (la|mi|nuestra) cuenta|\bme seguiste (porque|por)\b|\btengo varios recursos\b|para pasarte (el|lo) que (mejor|m[aá]s) te|dependiendo de (lo que hagas|a (lo )?que te dediques),? te (paso|env[ií]o|mando)|te (dejo|paso|comparto) esto que te (puede|va a) (servir|interesar))/i
// Reclamo de quien sale en una publicación (pide quitar su nombre, fotos o el post, o dice que no dio permiso): solo una persona del
// equipo puede hacerlo, así que el agente no promete nada (caso Stelar Suites en 321, 2026-11-04: «procedemos a retirar las imágenes»)
// También «fotografía», «no/ni autorizamos su uso» y «que la(s) eliminen/retiren» con pronombre (caso Hawkay Ecostays en 321, 2026-11-07)
const RECLAMO = /(\b(quit|retir|borr|elimin)(a|e|ar|en|an)\b[^.?!]{0,60}\b(publicaci[oó]n|post|foto(graf[ií]a)?s?|im[aá]gen(es)?|videos?|nombre|logo|contenido)|\b(publicaci[oó]n|foto(graf[ií]a)?s?|im[aá]gen(es)?|nombre|logo)\b[^.?!]{0,40}\b(quit|retir|borr|elimin)(a|e|ar|en|an)\b|sin (nuestro|mi|su) (permiso|autorizaci[oó]n|consentimiento)|derechos de autor|\bno (nos |los |les |lo |la )?(hemos|he|han|hab[ií]amos) (autorizado|dado (el )?permiso)|\bno (usen|use|utilicen|publiquen|suban) (nuestr[ao]s?|mis?) (casa|propiedad|foto(graf[ií]a)?s?|im[aá]gen(es)?|videos?|nombre|logo|marca)|\b(no|ni) (autorizamos|autoric[eé]|autorizo) (su|el) uso|\b(las?|los?) (quiten|retiren|borren|eliminen)\b|\b(foto(graf[ií]a)?s?|im[aá]gen(es)?|videos?|publicidad|contenido)\b[^.?!]{0,20}\b(robad[ao]s?|plagiad[ao]s?|falsa|falso)\b|\b(foto(graf[ií]a)?s?|im[aá]gen(es)?|videos?|contenido)\b[^.?!]{0,40}\bsin (permiso|autorizaci[oó]n|consentimiento)\b|\bno (pueden|puedes|puede|deben|debes|debe) (usar|utilizar|publicar|subir)\b[^.?!]{0,30}\b(foto(graf[ií]a)?s?|im[aá]gen(es)?|videos?|contenido|casa|propiedad|nombre|logo|marca)\b|\b(foto(graf[ií]a)?s?|im[aá]gen(es)?|videos?)\s+(son|es)\s+(de|del)\s+@[\w.]+)/i
// «… sin autorización», «no pueden utilizar las fotos» y «esas fotos son de @cuenta»: mismo reclamo (Hawkay en 321, 2026-11-07 tarde)
// Respuesta automática de otro negocio (su lista de precios o su mensaje de ausencia): un cliente no le dice a la marca «gracias por tu
// interés» ni «te envío nuestros precios». Contestarle es hablar con otro bot y en su voz (casos 321/Hawkay Ecostays y Byron Cujano, 2026-11-07)
/** Otra cuenta que entrega su recurso en frío (plantilla, guía, recurso…); cuenta solo si además trae un enlace (caso 2026-11-19).
 *  También en inglés («here is access to the … masterclass» + enlace) y el tutorial («Acá te explico cómo aplicar a … paso a paso» +
 *  enlace), Byron Cujano 2026-11-23. */
const RECURSO_FRIO = /\b(aqu[ií] (tienes|te va|va)|te (dejo|paso|comparto|env[ií]o) (mi|la|el|una|un|tu)|(mi|la|una) (plantilla|gu[ií]a) (gratis|gratuita|para que)|(ac[aá]|aqu[ií]) te (explico|muestro|enseño)|here(['’]s| is))\b[^?]{0,140}\b(plantillas?|gu[ií]as?|recursos?|ebooks?|skills?|masterclass|training|checklist|tutorial|paso a paso|webinar|replay)\b/i
// Y su saludo de bienvenida que le ofrece ayuda a la marca («¡Hola! ¿Cómo podemos ayudarte?», Byron Cujano, 2026-11-19): un cliente pide, no ofrece
// Promoción de servicios propios de otra cuenta (caso 2026-12-09: psicoterapeuta que invita a escribirle TERAPIA). Distingue mayúsculas a propósito: la palabra clave va en mayúsculas.
const PROMO_AJENA = /\b(escribe|comenta|escribe[sn]?) la (palabra|clave)\s+[«"“']?[A-Za-zÁÉÍÓÚÑáéíóúñ]{3,}|\breclam[aá]l[oa] ahora\b|\bescr[ií]b(eme|enos|ime)\s+[A-ZÁÉÍÓÚÑ]{4,}\b|\b(te|les) cuento c[oó]mo trabajo\b|\bdoy (sesiones|clases|asesor[ií]as|consultas) (online|en l[ií]nea|virtuales)/
// Invitación a un grupo de WhatsApp/Telegram de otra cuenta (caso Byron Cujano 2026-12-10: «grupo privado… mercado bursátil… responde Sí»; 2026-12-14: la verificación de edad del mismo grupo, «actividades de trading»)
const GRUPO_AJENO = /\b(he|hemos) creado un (grupo|canal|comunidad)\b[^.?!]{0,60}\b(whatsapp|telegram)\b|\b(grupo|canal|comunidad) (privad[oa]|exclusiv[oa]|vip) (en|de) (whatsapp|telegram)\b|\bmercado burs[aá]til\b|\bactividades de trading\b|\bcriptomonedas? o acciones\b/i
const AUTO_NEGOCIO =/(gracias por (tu|su) inter[eé]s|(en este momento|ahora mismo|por el momento|por ahora) no (podemos|puedo) (responder|atender|contestar)|(nos pondremos|me pondr[eé]) en contacto contigo|te (responderemos|contestaremos|atenderemos) (a la brevedad|pronto|en breve)|te (env[ií]o|paso|dejo|compartimos|enviamos) nuestr[ao]s (precios|tarifas|cat[aá]logo|men[uú])|(c[oó]mo|en qu[eé]) (te |le )?podemos (ayudar|servir)|gracias por comunicarte con nosotros|^\s*sent (with|via|from|by) [\w .-]{2,30}$)/i
// En un privado, un saludo que trae algo más («Hola en la playa») es alguien que busca algo, no cortesía (caso 321, 2026-11-05)
// Una risa («jaja», «jsjs», «xd») tampoco es un tema (caso Byron Cujano, 2026-11-15: «Jaja» → 4 frases de venta)
const SALUDO = /(?<!\p{L})((ja|je|ji|js|ha|he)+[jash]?|xd+|lol|hola|holi|buen[oa]s?|d[ií]as|tardes|noches|saludos|muchas|mil|gracias|ok|okey|listo|perfecto|genial|bendiciones|igualmente|a ti|a usted|amig[oa]s?|equipo)(?!\p{L})/giu
const traeTema = (t: string) => /\p{L}{2,}/u.test(t.replace(/@[\w.]+/g, '').replace(SALUDO, ''))
// Comentario sin pregunta ni intención: solo emojis, etiquetas o un saludo corto
export const soloCortesia = (t: string) => !/[?¿]/.test(t) && t.replace(/@[\w.]+/g, '').replace(/[\p{Extended_Pictographic}\p{Emoji_Component}\s!.,]/gu, '').length <= 30 &&
  !/(info|precio|costo|cuánto|cuanto|pedido|quiero|necesito|ayuda|interesa)/i.test(t)
// La publicación pide escribir una palabra («Escríbenos TERRENO y te mandamos el precio») y el comentario la trae: es alguien que pide lo
// prometido, no cortesía (caso 321, 2026-11-11: «terreno» en un anuncio salió recortado como si fuera un saludo). La palabra tiene que
// estar en MAYÚSCULAS en la publicación: «Comenta qué te parece» no pide ninguna
const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')
export function pideLaPalabra(entrante: string, publicacion: string): boolean {
  const p = palabraDelTexto(publicacion)
  return !!p && new RegExp(`(^|[^\\p{L}\\d])${p}([^\\p{L}\\d]|$)`, 'u').test(sinTildes(publicacion)) && trae(entrante, p)
}
// Palabras que no pueden cerrar una frase: si el corte de la cortesía termina en una, se quita («…la info completa por»)
// La IA narra el encargo antes de responder («Canal: mensaje directo. El mensaje dice: "…". Respondo como asesor de 321, sin mencionar
// "interno"…», 321, 2026-11-21): esas frases son su razonamiento, no la respuesta. También «Como esto es un chat privado, la respuesta
// va directa…» y «Te paso el paso a paso que tienes en el mensaje» (Byron Cujano, 2026-11-23)
const RAZONA = /^(el|este) (mensaje|texto|comentario) que me (pasas|env[ií]as|compartes)\b|\bno tengo nada que (responder|contestar)\b|^no (puedo|voy a|debo) (responder|contestar|respaldar|animar)\b|^(el |este )?(mensaje|comentario) (solo|sólo|con|de|que) [^.?!:]{0,50}:|\b(sin vender|no hace falta derivar)\b|^como ya (est[aá]n|estamos|est[aá]s) en (el|este) chat|^(canal|mensaje|quien escribe|texto de la publicaci[oó]n|instrucci[oó]n(es)?)\s*:|^(el|este|su) (mensaje|comentario) (dice|es|pide|pregunta)\s*:|^respondo (como|en (tono|calidad)|sin|con (la voz|el tono))\b|\bsin (mencionar|decir) [«"“']?(por )?interno|\b(seg[uú]n|cumpliendo|siguiendo) (las|mis) (reglas|instrucciones)\b|^como (esto|este) es un (chat|mensaje|canal) (privado|directo)|\bla respuesta va (directa|dirigida)\b|\bsin pedir(te|le) que (busques|busque|vayas|vaya) (a |por )?otro canal|^te (paso|copio|repito|devuelvo) (el|lo) [^.?!]{0,40}que (tienes|est[aá]|viene) en (el|tu|su) mensaje/i
// Frase que presenta al agente como asistente de IA (aviso del primer contacto, lib/aviso-ia.ts)
const PRESENTA_IA = /\basistente\b[^.?!]{0,80}(\bIA\b|inteligencia artificial)|(\bIA\b|inteligencia artificial)[^.?!]{0,60}\basistente\b/i
const COLGADA =/[\s,;:]+(por|al?|del?|en|con|para|sin|sobre|y|e|o|u|que|si|el|la|los|las|un|una|unos|unas|mi|tu|su|nuestr[oa]s?|te|me|se|lo|le|nos)$/i
// Una frase termina en . ! ? seguido de espacio (así «wa.me/…» o «4.50» no se parten)
const frases = (t: string) => t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean)

// «Ese no es su proyecto», «ustedes no hicieron ese trabajo», «robado», «engaño», «fake», «esas fotos son de @cuenta» (caso Hawkay en
// 321, 2026-11-07): acusan a la marca de mostrar como suya una obra ajena
const ACUSA_AJENO = /(\bno (es|son) (su|sus|tu|tus|vuestr[oa]s?|suy[oa]s?|tuy[oa]s?|de ustedes|de 321)\b|\b(ustedes|uds\.?|321) no (hicieron|construyeron|dise[ñn]aron|lo hicieron)\b|\bno (hicieron|construyeron|dise[ñn]aron) (ese|esa|eso|esto|este|esta|esas|esos)\b|\b(robad[ao]s?|plagiad[ao]s?|copiad[ao]s?)\b|\b(enga[ñn]o|enga[ñn]os[ao]s?|estafa|estafadores|mentirosos|ladrones|fake|falso|falsa|mentira)\b|\b(es|son) de @[\w.]+|\beso es de\b|\b(pidieron|piden|pidi[oó]|tienen|tiene|tienes|tuvieron|hay|con) (la |el |su )?(autorizaci[oó]n|permiso)\b|\bfalta de [eé]tica\b|\baprovech\w* del trabajo\b)/i
// «¿Pidieron autorización para ocupar esas fotos?» no entraba: el agente contestó que estaban autorizadas, falso (321/Hawkay, 2026-11-07)
// Quien habla como dueño de la obra (pide retirarla, no autorizó, menciona abogados): eso siempre lo atiende una persona, nunca el sarcasmo
const DUENO = /(\bexig\w+|derechos de autor|\b(no|ni) (nos |les )?(hemos |he )?(autorizad\w*|autorizamos|autoric\w*|dimos permiso)|\bnuestr[ao]s (foto\w*|im[aá]gen\w*|casas?|proyectos?|obras?|propiedad\w*|caba[ñn]as?|habitaci\w*)|\bnuestr[ao] (foto\w*|im[aá]gen|casa|proyecto|obra|propiedad|caba[ñn]a|habitaci[oó]n)\b|\bsin nuestro (permiso|consentimiento|autorizaci[oó]n)|\bsomos (los )?(due[ñn]os|propietarios)|abogad|demanda|denuncia|\b(la|las|lo|los) (quiten|retiren|borren|eliminen)\b)/i

/** Acusación sobre la obra de la publicación: 'persona' si habla como dueño (siempre lo atiende alguien del equipo), 'acusa' si es un
 *  tercero que dice que no es de la marca, null si no es nada de eso. */
export function acusacionDeObra(entrante: string): 'persona' | 'acusa' | null {
  if (!ACUSA_AJENO.test(entrante) && !RECLAMO.test(entrante)) return null
  return DUENO.test(entrante) ? 'persona' : 'acusa'
}

/** La publicación es un referente si así lo dice su texto o si al crearla se guardaron sus referentes (parametros.referentes). */
export const esReferente = (publicacion: string, referentes?: unknown) =>
  (Array.isArray(referentes) && referentes.length > 0) || /\breferentes?\b/i.test(publicacion)

const REGLAS_REFERENTE = [
  'La publicación muestra un REFERENTE: obra de otra empresa, y la publicación lo dice. La marca nunca dijo que fuera suya.',
  'Respondes con sarcasmo y humor negro, con seguridad y risa: desarmas la acusación, no a la persona.',
  'Siempre dices que es un referente y que nadie dijo que fuera de la marca. Nunca dices ni das a entender que esa obra es de la marca.',
  'Sin groserías ni insultos (nada de idiota, estúpido, ignorante, burro…) y sin burlas por apariencia, origen, género, edad ni nada personal. La gracia está en el argumento: primero se lee, después se acusa.',
  'Máximo 2 frases. Sin enlaces, sin números, sin vender ni invitar a escribir. Máximo 1 emoji.',
]

// Quien habla como dueño de la obra también recibe respuesta (Byron, 2026-11-07: «con respeto, pero le respondes; no quiero encargarme de
// esas pateticadas con mi tiempo»): firme y sin sarcasmo, sin prometer nada que el agente no puede cumplir
const REGLAS_DUENO = [
  'La publicación muestra un REFERENTE: obra de otra empresa. Quien escribe habla como dueño de esa obra.',
  'Respondes con respeto y firmeza, sin sarcasmo, sin burla y sin emojis.',
  'Dices que la publicación la muestra como referente y que la marca nunca dijo que fuera suya ni se la atribuyó.',
  'No te rebajas ni pides disculpas de más. No prometes retirar, borrar ni contactar: solo aclaras. Sin enlaces ni números.',
  'Máximo 2 frases.',
]

export function mensajesReferente(m: MarcaRedes, e: { texto: string; nombre?: string; publicacion?: string }, dueno = false) {
  const r = m.redes.referente
  const sistema = `${m.redes.quien_habla}\n\nLA MARCA: ${m.redes.que_hace}\n` + (dueno ? `\nREGLAS:\n${REGLAS_DUENO.map((x, i) => `${i + 1}. ${x}`).join('\n')}`
    : `CÓMO RESPONDES AQUÍ: ${r?.tono || ''}\n\nREGLAS:\n${REGLAS_REFERENTE.map((x, i) => `${i + 1}. ${x}`).join('\n')}` +
      (r?.ejemplos.length ? `\n\nRESPUESTAS APROBADAS (inspírate, no las copies igual):\n${r.ejemplos.map((x) => `- ${x}`).join('\n')}` : ''))
  const usuario = `${e.nombre ? `Quien escribe: ${e.nombre}. ` : ''}${e.publicacion ? `TEXTO DE LA PUBLICACIÓN: «${e.publicacion.slice(0, 600)}». ` : ''}Comentario público: «${e.texto.slice(0, 600)}». Responde en máximo 280 caracteres, completa.`
  return { max: 280, mensajes: [{ role: 'system', content: sistema }, { role: 'user', content: usuario }] }
}

const INSULTOS = /\b(idiota|est[uú]pid|imb[eé]cil|burr[oa]|tont[oa]|ignorante|brut[oa]|pendej|huev[oó]n|maric|mierda|put[oa]|cabr[oó]n|retrasad)\w*/i
const SE_ADJUDICA = /(\blo (construimos|dise[ñn]amos|hicimos) nosotros|(?<!\bno )\b(es|son) (una )?obras? (de 321|nuestras?)|(?<!\bno )\bnosotros (lo )?(construimos|hicimos|dise[ñn]amos) (ese|esa|eso|este|esta|esto))\b/i
const REFERENTE_FIJO = 'Nadie dijo que fuera nuestro: es un referente, y la publicación lo dice clarito 😉 Primero se lee, después se acusa.'
const DUENO_FIJO = 'La mostramos como referente: en ningún momento dijimos que la obra fuera nuestra ni nos la atribuimos. Nos pareció interesante mostrarla, con respeto por su trabajo.'
// Nunca afirmar permisos, autorizaciones ni legalidad: el agente no lo sabe (caso 2026-11-07: «están autorizadas… cumplen con todos los
// permisos legales», falso, y la dueña lo desmintió en el mismo hilo)
export const AFIRMA_PERMISO = /\b(autorizad[ao]s?|autorizaci[oó]n|permisos?|legal(es|mente)?|licencia(s|das?)?|derechos)\b/i
/** «Diseño, permisos, obra y venta» enumera lo que hace la marca: no afirma que algo esté autorizado ni legal (caso 321, 2026-12-07). */
const PERMISOS_COMO_SERVICIO = /\b(dise(?:ñ|ñ|n)o|tr[aá]mites?|gesti[oó]n)\s*,?\s*(y\s+)?permisos\b(\s*,?\s*(y\s+)?(obra|construcci[oó]n|venta|ventas))?|\bpermisos\s*,\s*(y\s+)?(obra|construcci[oó]n|venta|ventas)\b/gi
const PROMESA = /\b(retir|elimin|borr|baj)(a|amos|aremos|ar[eé]|o)\b|\b(te|le|les) (escribimos|escribiremos|contactamos|contactaremos)\b/i

/** Control fijo de la respuesta a una acusación en un referente: sin insultos, sin adjudicarse la obra, sin enlaces ni números, máximo 2
 *  frases y siempre diciendo que es un referente (si no, sale la respuesta aprobada). Al dueño de la obra: además sin emojis ni promesas. */
export function filtrarReferente(crudo: string, m: MarcaRedes, dueno = false): { texto: string; quitado: string[] } {
  const quitado: string[] = []
  const limpio = (crudo || '').trim().replace(/^["«]|["»]$/g, '').trim()
  // Al dueño, sin emojis: el emoji suele cerrar una frase, así que se cambia por un punto
  const sinEmojis = (t: string) => t.replace(/\s*[\p{Extended_Pictographic}‍️]+\s*/gu, '. ').replace(/([.!?:;,])\.\s/g, '$1 ').replace(/\s{2,}/g, ' ').trim()
  const buenas = frases(dueno ? sinEmojis(limpio) : limpio).filter((s) => {
    const insulto = s.match(INSULTOS)
    if (insulto) { quitado.push(`insulto «${insulto[0]}»`); return false }
    if (SE_ADJUDICA.test(s)) { quitado.push('se adjudica la obra'); return false }
    if (AFIRMA_PERMISO.test(s)) { quitado.push('habla de permisos o legalidad'); return false }
    if (dueno && PROMESA.test(s)) { quitado.push('promete algo que el agente no puede cumplir'); return false }
    if (/(https?:\/\/|wa\.me|www\.|\d{4,})/i.test(s)) { quitado.push('enlace o número'); return false }
    const mala = m.redes.prohibido.find((p) => p && s.toLowerCase().includes(p.toLowerCase()))
    if (mala) { quitado.push(`frase prohibida «${mala}»`); return false }
    return true
  })
  if (buenas.length > 2) quitado.push('más de 2 frases')
  let t = buenas.slice(0, 2).join(' ').trim()
  if (!/\breferente\b/i.test(t)) {
    quitado.push('no dijo que es un referente: sale la respuesta aprobada')
    t = dueno ? DUENO_FIJO : m.redes.referente?.ejemplos.find((x) => /\breferente\b/i.test(x)) || REFERENTE_FIJO
  }
  if (t.length > 280) { t = frases(t)[0] || (dueno ? DUENO_FIJO : REFERENTE_FIJO); quitado.push('recortado al máximo de caracteres') }
  return { texto: t, quitado }
}

/** Spam o mensaje automático de otra cuenta: no se responde por ningún camino (ni la voz de la marca ni el setter de 321). */
export function noResponder(entrante: string): string | null {
  if (SPAM.test(entrante) || PROMO_AJENA.test(entrante) || GRUPO_AJENO.test(entrante)) return 'spam de promoción'
  if (BOT_AJENO.test(entrante) || AUTO_NEGOCIO.test(entrante) || ((RECURSO_FRIO.test(entrante) || /\beste (video|reel) es para ti\b/i.test(entrante)) && /https?:\/\//i.test(entrante))) return 'mensaje automático de otra cuenta'
  return null
}

/**
 * El privado del setter de 321 no pasa por `filtrar` (lo redacta su propio agente): aquí se le quitan las frases prohibidas de la ficha y
 * las comunes (caso 2026-11-16: salió «¡Gracias por tu interés!»). Si todo era prohibido se deja como estaba: un privado vacío es peor.
 */
export function sinProhibidas(texto: string, m: MarcaRedes): { texto: string; quitado: string[] } {
  const quitado: string[] = []
  const lista = [...PROHIBIDAS, ...m.redes.prohibido.map((x) => x.toLowerCase())].filter(Boolean)
  let limpio = texto
  for (const s of frases(texto)) {
    const mala = lista.find((p) => s.toLowerCase().includes(p))
    if (mala) { quitado.push(`frase prohibida «${mala}»`); limpio = limpio.replace(s, '') }
  }
  // Se quita solo la frase: los saltos de línea del privado (enlaces en su renglón) se conservan
  limpio = limpio.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+/gm, '').replace(/\n{3,}/g, '\n\n').trim()
  if (!limpio || !quitado.length) return { texto, quitado: [] }
  return { texto: limpio, quitado }
}

/** WhatsApp que no es de la ficha de esta marca (caso 2026-11-05: el privado de 321 salió con el WhatsApp de Byron Cujano). */
export function whatsappAjeno(texto: string, m: MarcaRedes): string | null {
  const propios = m.redes.enlaces.map((x) => x.replace(/\D/g, '')).filter(Boolean)
  for (const [, n] of texto.matchAll(/wa\.me\/(\d+)/gi)) if (!propios.some((p) => p.includes(n))) return `wa.me/${n}`
  return null
}

// La IA habla de su propio trabajo («Es un DM…», «te paso la respuesta lista para enviar», «no tengo el mensaje original», «puedes
// contestarle algo así»): no es una respuesta para el cliente y no sale nada (casos Byron Cujano, 2026-12-13). Pasa a una persona.
const PIDE_INFO = /^(m[aá]s )?(info|informaci[oó]n|precios?|costos?|cu[aá]nto( cuesta| vale)?|detalles?)[\s.!?¿]*$/i
const META_IA = /(^|[.!?\n]\s*)(es|esto es) un (dm|comentario|mensaje) (privado |directo )?(,|así que|por lo que)|lista para enviar|\b(te paso|aqu[ií] (tienes|va)) la respuesta\b|no tengo el mensaje original|entiendo que quieres una respuesta|\bpuedes (contestarle|responderle|responder) algo as[ií]\b|\bsin mencionar lo de\b|\bel mensaje de la persona\b|\bno hay nada que responder\b|\bno puedo ayudar(te)? a (responder|contestar|redactar)\b/i
/**
 * Control fijo, sin IA, antes de enviar (regla C y «el agente cumple siempre»). Devuelve el texto listo o '' si no se debe enviar, con
 * lo que quitó y por qué.
 */
export function filtrar(crudo: string, m: MarcaRedes, publicacion: string, max: number, entrante = '', dm = max > 280): { texto: string; quitado: string[]; avisar: boolean } {
  const quitado: string[] = []
  const no = noResponder(entrante)
  if (no) return { texto: '', quitado: ['IGNORAR', no], avisar: false }
  const pase = (inicio: string) => dm ? `${inicio} En un momento te responde una persona del equipo.` : `${inicio.replace(/\.$/, ',')} te escribo por mensaje directo.`
  // Reclamo o acusación de que la obra no es de la marca (fuera del modo referente): lo atiende una persona, sin promesas
  if (acusacionDeObra(entrante)) return { texto: pase('Gracias por avisarnos.'), quitado: ['reclamo: lo atiende una persona'], avisar: true }
  const cortesia = !!entrante && soloCortesia(entrante) && !(dm && traeTema(entrante)) && !pideLaPalabra(entrante, publicacion)
  let t = (crudo || '').trim().replace(/^["«]|["»]$/g, '').trim()
  // [AVISAR]: la persona pidió que la contacten; la respuesta sale y además se avisa a una persona del equipo
  const avisar = /^\[avisar\]/i.test(t)
  t = t.replace(/^\[avisar\]\s*/i, '')
  // La IA dijo IGNORAR a quien pide información con una sola palabra («Info», «Precio», «Más información», caso 321, 2026-12-14): es un
  // cliente. Sale la invitación al cierre de la marca; sin cierre, lo atiende una persona.
  if ((!t || /^ignorar\b/i.test(t)) && PIDE_INFO.test(entrante.trim())) {
    const wa = m.redes.enlaces[0]
    return wa ? { texto: `Con gusto. Escríbenos al WhatsApp ${wa} y te enviamos la información.`, quitado: ['IGNORAR de la IA a un pedido de información'], avisar: false }
      : { texto: pase('Gracias por escribir.'), quitado: ['IGNORAR de la IA a un pedido de información'], avisar: true }
  }
  if (!t || /^ignorar\b/i.test(t)) return { texto: '', quitado: ['IGNORAR'], avisar: false }
  if (META_IA.test(t)) return { texto: '', quitado: ['razonamiento interno de la IA: la responde una persona'], avisar: true }
  // La IA narra que corrige su apertura («Hola no, perdón, arranco distinto: qué tal!», Byron Cujano, 2026-12-19): se quita todo ese preámbulo
  t = t.replace(/^\s*(¡?\s*hola[!,.]?\s*)?(no[,.]?\s*)?(perd[oó]n[,.]?\s*)?(arranco|empiezo|comienzo) (distinto|diferente)\s*[:,.]?\s*(¡?\s*qu[eé] tal\s*[!?.]*\s*)?/i, '').trim() || t
  const sinApertura = t.replace(APERTURAS, '')
  if (sinApertura !== t && sinApertura.trim()) { quitado.push('apertura con saludo'); t = sinApertura.trim(); t = t.charAt(0).toUpperCase() + t.slice(1) }
  const permitidos = m.redes.enlaces.map((x) => x.toLowerCase())
  const enPublicacion = (x: string) => publicacion.replace(/\s/g, '').includes(x.replace(/\s/g, ''))
  const buenas = frases(t).filter((s) => {
    const baja = s.toLowerCase()
    if (RAZONA.test(s)) { if (!quitado.includes('razonamiento interno de la IA')) quitado.push('razonamiento interno de la IA'); return false }
    const mala = [...PROHIBIDAS, ...m.redes.prohibido.map((x) => x.toLowerCase())].find((p) => p && baja.includes(p))
    if (mala) { quitado.push(`frase prohibida «${mala}»`); return false }
    if (AFIRMA_PERMISO.test(s.replace(PERMISOS_COMO_SERVICIO, ''))) { quitado.push('habla de permisos o legalidad'); return false }
    // «El costo varía según el proyecto» dice lo mismo que «depende» sin dar nada (caso 321, 2026-11-05): se lleva al cierre
    const depende = s.match(/\b(precios?|costos?|valor(es)?|tarifas?|inversi[oó]n)\b[^.?!]{0,20}\b(depende|dependen|var[ií]a|var[ií]an)\b/i)
    if (depende) { quitado.push(`frase prohibida «${depende[0]}»`); return false }
    const enlaces = s.match(/(https?:\/\/\S+|wa\.me\/\S+|www\.\S+|\b[\w-]+\.(com|ec|net|org|io|ai)(\/\S*)?)/gi) || []
    const ajeno = enlaces.find((u) => !permitidos.some((p) => u.toLowerCase().replace(/[).,]+$/, '').includes(p.replace(/^https?:\/\//, ''))))
    if (ajeno) { quitado.push(`enlace fuera de la ficha «${ajeno}»`); return false }
    const numeros = s.replace(/(https?:\/\/\S+|wa\.me\/\S+)/gi, '').match(/\+?\d[\d\s-]{6,}\d/g) || []
    const tel = numeros.find((n) => !permitidos.some((p) => p.replace(/\D/g, '').includes(n.replace(/\D/g, ''))))
    if (tel) { quitado.push(`número fuera de la ficha «${tel}»`); return false }
    const plata = s.match(/(\$\s?\d[\d.,]*|\d[\d.,]*\s?(usd|dólares|dolares))/gi) || []
    const inventada = plata.find((p) => !enPublicacion(p.replace(/(usd|dólares|dolares)/i, '').trim().replace(/[.,]+$/, '')))
    if (inventada) { quitado.push(`precio que no está en la publicación «${inventada}»`); return false }
    return true
  })
  // Si pidió que lo contacten, solo va el «te escribo» (en un DM, que responde una persona): nada de vender encima. Si la IA no lo dijo
  // en la primera frase, sale el pase fijo
  if (avisar && (buenas.length > 1 || !buenas.length)) {
    const dice = dm ? /(una persona|te (respond|contest|escrib))/i : /(mensaje directo|te escrib)/i
    quitado.push('pidió que lo contacten: solo el pase a una persona')
    buenas.splice(0, buenas.length, buenas[0] && dice.test(buenas[0]) ? buenas[0] : pase('Gracias por escribir.'))
  }
  // A un emoji o una felicitación se le agradece, no se le vende
  if (cortesia && !avisar) {
    const VENTA = /(si quieres|cuando quieras|wa\.me|https?:|whatsapp|escr[ií]b|mensaje directo|pedido|diagn[oó]stico)/i
    // A un comentario sin palabras (solo emojis), un «¡Así es!» suelto no responde a nada (caso 321, 2026-11-07/08: «😎😎😎» → «¡Así es!»
    // tres veces): se usa la frase siguiente sin venta y, si no hay, un agradecimiento
    const sinPalabras = !/\p{L}/u.test(entrante.replace(/@[\w.]+/g, ''))
    const SOLO_SI = /^[¡!\s]*(as[ií] es|exacto|claro|totalmente|correcto|eso es|tal cual|s[ií])[\s!.]*$/i
    let sinVenta = buenas.filter((s) => !VENTA.test(s) && !(sinPalabras && SOLO_SI.test(s))).slice(0, 1)
    // Frase única que agradece y vende sin punto en medio: se corta donde empieza la venta
    if (!sinVenta.length && buenas[0]) { let corte = buenas[0].split(VENTA)[0].trim().replace(/[,;:]$/, ''); while (COLGADA.test(corte)) corte = corte.replace(COLGADA, ''); if (corte.length >= 10 && !(sinPalabras && SOLO_SI.test(corte))) sinVenta = [corte] }
    if (!sinVenta.length && sinPalabras && buenas.some((s) => SOLO_SI.test(s))) sinVenta = ['¡Gracias por comentar!']
    if (sinVenta.length && (sinVenta.length < buenas.length || sinVenta[0] !== buenas[0])) { quitado.push('cortesía: una frase y sin venta'); buenas.splice(0, buenas.length, ...sinVenta) }
  }
  // Comentario público con la presentación de IA (primer contacto): si no cabe junto a la respuesta, la presentación es lo que sale y la
  // ruta pone la firma corta de IA (`conFirmaIA`). Casos 321, 2026-11-21: «En Guayaquil ??» y «Información» quedaron solo con «Soy el
  // asistente de IA…» y sin la respuesta
  if (!dm) {
    const util = buenas.filter((s) => !(PRESENTA_IA.test(s) && !/(wa\.me\/|https?:\/\/|www\.)/i.test(s)))
    if (util.length && util.length < buenas.length && (buenas.length > 2 || buenas.join(' ').length > max)) {
      buenas.splice(0, buenas.length, ...util); quitado.push('comentario: la presentación de IA pasa a la firma corta')
    }
  }
  // Comentario público: máximo 2 frases (caso 321, 2026-11-08: «Que? No se entiende nada XD» → 3 frases). Queda la primera y, si la IA
  // lo puso, el cierre con el enlace de la ficha
  if (!dm && buenas.length > 2) {
    const cierre = buenas.slice(1).find((s) => /(wa\.me\/|https?:\/\/|www\.)/i.test(s))
    buenas.splice(0, buenas.length, buenas[0], cierre || buenas[1])
    quitado.push('comentario: máximo 2 frases')
  }
  t = buenas.join(' ').replace(/\s{2,}/g, ' ').trim()
  if (enIngles(t)) return { texto: '', quitado: [...quitado, 'respuesta en inglés'], avisar: false }
  // La IA se quedó sin espacio a mitad de frase: esa frase no sale (nada cortado a la mitad)
  if (frases(t).length > 1 && !/([.!?…)»"]|\p{Extended_Pictographic}|wa\.me\/\S+|https?:\/\/\S+)\s*$/u.test(t)) {
    quitado.push('frase cortada a la mitad'); t = frases(t).slice(0, -1).join(' ')
  }
  // Comentario largo con el cierre al final: el recorte se quedaba con la primera frase y botaba el WhatsApp (caso 321, 2026-11-22,
  // «Cangrejera»). Si la respuesta y el cierre largo no caben, el cierre se resume a «Escríbenos al wa.me/…» con el enlace que puso la IA
  if (!dm && t.length > max) {
    const fr = frases(t), i = fr.findIndex((s, k) => k > 0 && /(wa\.me\/\S+|https?:\/\/\S+)/i.test(s))
    const enlace = i > 0 ? fr[i].match(/(wa\.me\/[\w/]+|https?:\/\/[^\s),]+)/i)?.[0] : null
    const corto = enlace ? `${fr[0]} Escríbenos al ${enlace}.` : ''
    if (corto && corto.length <= max) { t = corto; quitado.push('comentario largo: el cierre va corto') }
  }
  if (t.length > max) {
    const corte = t.slice(0, max), fin = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '))
    t = (fin > max * 0.5 ? corte.slice(0, fin + 1) : corte).trim()
    quitado.push('recortado al máximo de caracteres')
  }
  return { texto: t, quitado, avisar }
}

/** Dónde se publica la respuesta según el canal (Graph API de Meta). */
export function destino(canal: Canal, m: MarcaRedes, replyId: string, textoOriginal: string) {
  const texto = sinEnlacesDelProveedor(textoOriginal)   // regalos desde nuestro dominio (Byron, 2026-11-11)
  const G = 'https://graph.facebook.com/v22.0/'
  if (canal === 'FB_CMT') return { url: `${G}${replyId}/comments`, body: { message: texto } }
  if (canal === 'IG_CMT') return { url: `${G}${replyId}/replies`, body: { message: texto } }
  return { url: `${G}${m.redes.pagina_id}/messages`, body: { recipient: { id: replyId }, messaging_type: 'RESPONSE', message: { text: texto } } }
}
