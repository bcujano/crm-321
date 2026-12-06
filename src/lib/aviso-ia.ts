// Aviso de IA (Política de Uso de Anthropic, vigente desde el 12-nov-2026). Byron, 19-nov: «que diga que es una IA pero sin asustar…
// estamos a la vanguardia, soy el asistente IA de la empresa; mi objetivo contigo es saber si estás en etapa de darnos tu dinero y si
// nosotros somos la opción correcta… No quiero que sea una plantilla». Dos capas:
// 1. `instruccionPresentacionIA`: en el primer mensaje de cada conversación el agente recibe QUÉ comunicar y lo dice con sus palabras.
// 2. Control fijo (`avisarSiToca` → `normalizarPresentacionIA`): «Soy el asistente IA de {marca}» metido en el saludo, una sola vez;
//    las formas secas («soy una IA», «soy un bot», «inteligencia artificial») nunca salen (Byron, 23-nov).
// La primera respuesta = la primera a esa persona por ese canal, o la primera tras 30 días sin hablar.
// Nunca en mensajes escritos por una persona ni en seguimientos programados (esos no son el inicio de una conversación).
import { getServiceClient } from '@/lib/supabase'

// Byron, 6-dic: «no quiero que diga que es la IA de 321, es más, no debe mencionarlo; solo se debe enfocar en la conversación con el lead».
// Por defecto la presentación está APAGADA: el agente no se presenta ni dice que es una IA por su cuenta (y si lo hace, se le quita). Siguen
// valiendo dos reglas fijas: nunca se hace pasar por una persona, y si le preguntan directamente quién es, dice la verdad en una frase.
// `AGENTE_PRESENTA_IA=1` vuelve a encender la presentación fija «Soy el asistente IA de {marca}» (Política de Uso de Anthropic, 12-nov).
export const presentacionActiva = () => process.env.AGENTE_PRESENTA_IA === '1'

const VIGENCIA_DIAS = 30

/** La única presentación permitida (Byron, 23-nov: «ningún agente se presenta como IA así seco, debe ser más sutil, tipo soy el asistente
 *  IA de blablabla»). `marca` sale de la ficha de la marca o de la variable de entorno, nunca escrita aquí. */
export function presentacionIA(marca: string) {
  return `Soy el asistente IA de ${marca}`
}

/** Qué debe hacer el primer mensaje. La presentación es una frase fija metida en el saludo; lo demás, con sus palabras. */
export function instruccionPresentacionIA(marca: string) {
  return `PRIMER MENSAJE DE ESTA CONVERSACIÓN (obligatorio en esta respuesta): empieza con el saludo y, en esa misma frase, preséntate EXACTAMENTE así: «${presentacionIA(marca)}». Ejemplo de forma: «¡Hola! ${presentacionIA(marca)}, cuéntame…». Una sola vez, dentro del saludo, nunca como mensaje o frase suelta. NUNCA digas «soy una IA», «soy un bot», «inteligencia artificial» ni «asistente virtual». Después, con tus propias palabras y en el tono de la persona, deja claro tu objetivo (entender si está en etapa de invertir en su idea, proyecto o empresa y si ${marca} es la opción correcta), sin plantilla, sin asustar y sin sonar agresivo con el dinero, y atiende lo que escribió.`
}

/** ¿La respuesta ya dice que es una IA (en cualquier forma)? */
export const DICE_IA = /(^|[^\p{L}])(IA|I\.A\.|AI|[Ii]nteligencia [Aa]rtificial|[Aa]rtificial [Ii]ntelligence)(?![\p{L}])/u

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Formas secas o largas de presentarse que nunca salen: se reescriben a la presentación buena.
const FIRMA_VIEJA = /\n*\s*—\s*Asistente (?:con|de) (?:inteligencia artificial|IA) de [^\n]+\s*$/i
const SOY_SECO = /\b[Ss]oy\s+(?:una|un|tu)\s+(?:IA|I\.A\.|inteligencia\s+artificial|bot|chatbot|robot|asistente\s+virtual)(?![\p{L}])(?:\s+de\s+[^\s,.!?]+)?/gu
const ASISTENTE_LARGO = /\b(el\s+|un\s+|tu\s+)?asistente\s+(?:virtual\s+)?(?:de|con)\s+(?:la\s+)?(?:inteligencia\s+artificial|IA)(?![\p{L}])(?:\s*\((?:IA|AI)\))?/giu
const PALABRA_SALUDO = String.raw`¡?\s*(?:hola|buen(?:os|as)\s+(?:d[ií]as|tardes|noches)|qu[eé]\s+tal|saludos)(?![\p{L}])`
// Saludo completo hasta el primer «!» o «.» («¡Hola, Ana!»); si no, solo la palabra del saludo y su coma («Buenas tardes,»).
const SALUDO_LARGO = new RegExp(String.raw`^(${PALABRA_SALUDO}[^.!?¿\n]{0,40}[!.])(\s*)`, 'iu')
const SALUDO_CORTO = new RegExp(String.raw`^(${PALABRA_SALUDO}),?(\s*)`, 'iu')

/**
 * Control fijo de la presentación como IA. Siempre: reescribe las formas secas («soy una IA», «soy un bot», «asistente con inteligencia
 * artificial»…) a «Soy el asistente IA de {marca}» y deja la presentación una sola vez. Si `primera` (inicio de la conversación) y no se
 * presentó, la mete en el saludo. Si no es la primera, la quita (va una sola vez por conversación).
 */
export function normalizarPresentacionIA(texto: string, marca: string, o: { primera: boolean; activa?: boolean }): string {
  let t = String(texto || '').replace(FIRMA_VIEJA, '').trim()
  if (!t) return t
  if (!(o.activa ?? presentacionActiva())) {
    // Apagada: se quita solo la presentación fija («Soy el asistente IA de {marca}»); una respuesta sincera a «¿eres un bot?» se deja como está.
    const FIJA = new RegExp(String.raw`\s*(?:[Ss]oy|[Tt]e (?:escribe|habla|atiende)|[Ee]s)\s+(?:el|tu)\s+asistente IA de ${esc(marca)}[,.]?`, 'g')
    const sin = t.replace(FIJA, ' ').replace(/^[,.\s]+/, '').replace(/([!¡?¿])\s*[,.]\s*/g, '$1 ').replace(/\s{2,}/g, ' ').trim()
    return sin || t
  }
  const frase = presentacionIA(marca)
  t = t.replace(SOY_SECO, (m) => (m[0] === 's' ? frase[0].toLowerCase() + frase.slice(1) : frase)).replace(ASISTENTE_LARGO, (_m, art: string | undefined) => `${art || ''}asistente IA`)
  // «asistente IA» sin la marca → con la marca.
  t = t.replace(/\b(asistente IA)(?!\s+de\b)/g, `$1 de ${marca}`)
  const PRES = new RegExp(`\\s*(?:[Ss]oy|[Tt]e (?:escribe|habla|atiende)|[Ee]s)\\s+(?:el|tu)\\s+asistente IA de ${esc(marca)}[,.]?`, 'g')
  const yaEsta = new RegExp(`asistente IA de ${esc(marca)}`, 'i').test(t)
  if (!o.primera) {
    // Ya se presentó antes en esta conversación: no se repite.
    const sin = t.replace(PRES, '').replace(/^[,.\s]+/, '').replace(/([!¡?¿])\s*[,.]\s*/g, '$1 ').replace(/\s{2,}/g, ' ').trim()
    return sin || t
  }
  if (yaEsta) {
    // Una sola vez: se conserva la primera aparición.
    let visto = false
    return t.replace(PRES, (m) => { if (visto) return ''; visto = true; return m }).replace(/\s{2,}/g, ' ').trim()
  }
  const s = SALUDO_LARGO.exec(t) || SALUDO_CORTO.exec(t)
  if (s) {
    const saludo = s[1].replace(/[.,]$/, '').trim()
    const conAbre = /^¡/.test(saludo) ? saludo : `¡${saludo}`
    const conCierra = /!$/.test(conAbre) ? conAbre : `${conAbre}!`
    return `${conCierra} ${frase}. ${t.slice(s[0].length)}`.replace(/\s{2,}/g, ' ').trim()
  }
  return `¡Hola! ${frase}. ${t}`
}

/** Compatibilidad: primer mensaje con la presentación buena. */
export function conFirmaIA(texto: string, marca: string) {
  return normalizarPresentacionIA(texto, marca, { primera: true })
}

/** Clave estable de la persona en un canal: el lead si existe, si no los últimos 9 dígitos del teléfono o el id de la red. */
export function clavePersona(p: { leadId?: string | null; telefono?: string | null; deId?: string | null }) {
  if (p.leadId) return String(p.leadId)
  const t = String(p.telefono || '').replace(/\D/g, '').slice(-9)
  if (t) return `tel:${t}`
  return p.deId ? `red:${p.deId}` : null
}

/** ¿Toca avisar? Sí si el agente de este canal no le ha dado el aviso en los últimos 30 días. Si la base falla, se avisa. */
export async function tocaAvisoIA(canal: string, clave: string | null) {
  if (!presentacionActiva()) return false
  if (!clave) return true
  const desde = new Date(Date.now() - VIGENCIA_DIAS * 86400e3).toISOString()
  const { data, error } = await getServiceClient().from('trazas').select('id').eq('entidad', 'aviso_ia').eq('entidad_id', clave).eq('evento', canal).gte('created_at', desde).limit(1)
  if (error) return true
  return !data?.length
}

export async function anotarAvisoIA(canal: string, clave: string | null) {
  if (!clave) return
  await getServiceClient().from('trazas').insert({ entidad: 'aviso_ia', entidad_id: clave, evento: canal, actor: 'sistema', detalle: {} }).then(() => undefined, () => undefined)
}

/** Control fijo en CADA respuesta de un agente: presentación buena al iniciar la conversación (y se anota), nunca formas secas ni repetida. */
export async function avisarSiToca(texto: string, o: { canal: string; marca: string; leadId?: string | null; telefono?: string | null; deId?: string | null; probar?: boolean }) {
  if (!texto.trim()) return texto
  if (!presentacionActiva()) return normalizarPresentacionIA(texto, o.marca, { primera: false, activa: false })
  const clave = clavePersona(o)
  const primera = await tocaAvisoIA(o.canal, clave).catch(() => true)
  if (primera && !o.probar) await anotarAvisoIA(o.canal, clave)
  return normalizarPresentacionIA(texto, o.marca, { primera })
}
