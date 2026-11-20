// Aviso de IA (Política de Uso de Anthropic, vigente desde el 12-nov-2026; orden de dirección general del 19-nov): quien conversa con un
// agente sabe desde el primer mensaje que le responde una inteligencia artificial. Es un control fijo del sistema, no una instrucción
// al modelo: la primera respuesta del agente a cada persona (o la primera tras 30 días sin hablar) lleva una firma corta al final.
// Nunca en mensajes escritos por una persona ni en seguimientos programados (esos no son el inicio de una conversación).
import { getServiceClient } from '@/lib/supabase'

const VIGENCIA_DIAS = 30

/** La firma que se agrega. `marca` es el nombre corto (321, AiUDA). */
export function firmaIA(marca: string) {
  return `— Asistente con inteligencia artificial de ${marca}`
}

export function conFirmaIA(texto: string, marca: string) {
  const t = texto.trim()
  if (!t || /inteligencia artificial de /i.test(t.slice(-80))) return t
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

/** Atajo: agrega la firma si toca y lo anota. Devuelve el texto final. */
export async function avisarSiToca(texto: string, o: { canal: string; marca: string; leadId?: string | null; telefono?: string | null; deId?: string | null; probar?: boolean }) {
  if (!texto.trim()) return texto
  const clave = clavePersona(o)
  if (!(await tocaAvisoIA(o.canal, clave).catch(() => true))) return texto
  if (!o.probar) await anotarAvisoIA(o.canal, clave)
  return conFirmaIA(texto, o.marca)
}
