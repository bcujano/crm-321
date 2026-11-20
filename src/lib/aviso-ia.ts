// Aviso de IA (Política de Uso de Anthropic, vigente desde el 12-nov-2026). Byron, 19-nov: «que diga que es una IA pero sin asustar…
// estamos a la vanguardia, soy el asistente IA de la empresa; mi objetivo contigo es saber si estás en etapa de darnos tu dinero y si
// nosotros somos la opción correcta… No quiero que sea una plantilla». Dos capas:
// 1. `instruccionPresentacionIA`: en el primer mensaje de cada conversación el agente recibe QUÉ comunicar y lo dice con sus palabras.
// 2. Respaldo fijo (`avisarSiToca`): si esa primera respuesta no dice que es una IA, se agrega una firma corta al final.
// La primera respuesta = la primera a esa persona por ese canal, o la primera tras 30 días sin hablar.
// Nunca en mensajes escritos por una persona ni en seguimientos programados (esos no son el inicio de una conversación).
import { getServiceClient } from '@/lib/supabase'

const VIGENCIA_DIAS = 30

/** Qué debe comunicar el primer mensaje. No es un texto fijo: el modelo lo dice a su manera, en el tono de la persona. */
export function instruccionPresentacionIA(marca: string) {
  return `PRIMER MENSAJE DE ESTA CONVERSACIÓN (obligatorio en esta respuesta): preséntate como el asistente de inteligencia artificial (IA) de ${marca}. Con tus propias palabras, adaptado al tono de la persona y a lo que escribió, sin plantilla, transmite esta idea: en ${marca} estamos a la vanguardia y por eso le atiende su asistente con IA; tu objetivo es entender si está en etapa de invertir en su idea, proyecto o empresa, y si ${marca} es la opción correcta para eso. Dilo directo, con respeto y con naturalidad: sin pedir disculpas, sin sonar a robot, sin asustar y sin sonar agresivo con el dinero. No copies frases de esta instrucción (ni «estamos a la vanguardia y por eso te atiendo yo» ni «etapa de invertir» tal cual): cada vez dilo distinto, como lo diría una persona, conectado con lo que la persona escribió. Una o dos frases, y en la misma respuesta atiende lo que escribió. Las palabras «IA» o «inteligencia artificial» (o «AI» si la persona escribe en inglés) deben aparecer.`
}

/** ¿La respuesta ya dice que es una IA? */
export const DICE_IA = /(^|[^\p{L}])(IA|I\.A\.|AI|[Ii]nteligencia [Aa]rtificial|[Aa]rtificial [Ii]ntelligence)(?![\p{L}])/u

/** La firma que se agrega. `marca` es el nombre corto (321, AiUDA). */
export function firmaIA(marca: string) {
  return `— Asistente con inteligencia artificial de ${marca}`
}

export function conFirmaIA(texto: string, marca: string) {
  const t = texto.trim()
  if (!t || DICE_IA.test(t)) return t
  return `${t}\n\n${firmaIA(marca)}`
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

/** Respaldo: si toca y la respuesta no dijo que es una IA, agrega la firma. Anota el aviso. Devuelve el texto final. */
export async function avisarSiToca(texto: string, o: { canal: string; marca: string; leadId?: string | null; telefono?: string | null; deId?: string | null; probar?: boolean }) {
  if (!texto.trim()) return texto
  const clave = clavePersona(o)
  if (!(await tocaAvisoIA(o.canal, clave).catch(() => true))) return texto
  if (!o.probar) await anotarAvisoIA(o.canal, clave)
  return conFirmaIA(texto, o.marca)
}
