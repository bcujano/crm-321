// Plantillas de WhatsApp de Academy (fase de seguimiento) y datos de pago por transferencia.
// Todo vive en `academy_config` (datos, no código): otra empresa lo cambia en Configuración.
// Las plantillas usan las mismas variables que los mensajes automáticos ({nombre}, {curso}…); para Meta
// se convierten en {{1}}, {{2}}… en el orden en que aparecen.
import { getServiceClient } from '@/lib/supabase'
import { completar, fechaLarga, horaCorta, precioVigenteDe, proximaFecha } from './servidor'
import { dinero, totalTarjeta } from './precios'
import type { Curso } from './tipos'
import { ENVIO_DEMO, esTelefonoDemo } from '@/lib/demo'

export interface Transferencia { banco: string; tipo_cuenta: string; numero: string; titular: string; identificacion: string }
export interface Plantilla { nombre: string; titulo: string; texto: string }
export type EstadoMeta = 'APPROVED' | 'PENDING' | 'REJECTED' | 'PAUSED' | 'DISABLED' | 'NO_REGISTRADA' | 'SIN_CONEXION'

export const TRANSFERENCIA_VACIA: Transferencia = { banco: '', tipo_cuenta: '', numero: '', titular: '', identificacion: '' }

/** Las 4 recomendadas en docs/15-whatsapp-academy.md (categoría Utilidad). Se usan si no hay otras guardadas. */
export const PLANTILLAS_BASE: Plantilla[] = [
  { nombre: 'academy_recordatorio_pagos', titulo: 'Recordatorio de pago', texto: 'Hola {nombre}, tu lugar en {curso} sigue apartado. Escríbenos «LISTO» y te enviamos tu link de pago.' },
  { nombre: 'academy_pago_confirmado', titulo: 'Pago confirmado', texto: 'Hola {nombre}, recibimos tu pago de {precio}. ¡Tu lugar en {curso} está confirmado! Fecha: {fecha}.' },
  { nombre: 'academy_recordatorio_curso', titulo: 'Recordatorio del curso', texto: 'Hola {nombre}, tu taller {curso} es el {fecha} a las {hora} en {lugar}. Responde «CONFIRMO» para asistir.' },
  { nombre: 'academy_post_curso', titulo: 'Después del curso', texto: 'Hola {nombre}, gracias por asistir a {curso}. ¿Te cuento cómo aplicarlo en tu negocio? Responde «SÍ».' },
]

const db = () => getServiceClient()
const leer = async <T,>(clave: string): Promise<T | null> => {
  const { data } = await db().from('academy_config').select('valor').eq('clave', clave).maybeSingle()
  return (data?.valor as T) ?? null
}

export async function getTransferencia(): Promise<Transferencia> {
  return { ...TRANSFERENCIA_VACIA, ...((await leer<Transferencia>('transferencia')) || {}) }
}
export const transferenciaLista = (t: Transferencia) => !!(t.banco && t.numero && t.titular)
export const textoTransferencia = (t: Transferencia) =>
  `${t.banco} · Cuenta ${t.tipo_cuenta.toLowerCase()} N.º ${t.numero} · Titular: ${t.titular}${t.identificacion ? ` · RUC/cédula ${t.identificacion}` : ''}`

export async function getPlantillas(): Promise<Plantilla[]> {
  const p = await leer<Plantilla[]>('plantillas')
  return Array.isArray(p) && p.length ? p : PLANTILLAS_BASE
}

/** Variables en orden de aparición: «Hola {nombre}… {curso}» → ['nombre', 'curso']. */
export const variablesDe = (texto: string) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
/** Texto tal como se registra en Meta: {nombre} → {{1}}. */
export const textoParaMeta = (texto: string) => { let i = 0; return texto.replace(/\{(\w+)\}/g, () => `{{${++i}}}`) }
export const rellenar = (texto: string, v: Record<string, string>) => texto.replace(/\{(\w+)\}/g, (_, k) => v[k] || '—')

export const plantillasActivas = () => process.env.ACADEMY_PLANTILLAS_ACTIVAS === '1'

/** Estado de cada plantilla en la cuenta de WhatsApp de Academy (lectura directa de Meta, sin IA). */
export async function estadosEnMeta(): Promise<Record<string, EstadoMeta> | null> {
  const waba = process.env.ACADEMY_WA_WABA_ID, token = process.env.ACADEMY_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN
  if (!waba || !token) return null
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?fields=name,status&limit=100&access_token=${token}`, { signal: AbortSignal.timeout(8000) })
    const j = await r.json()
    if (!r.ok) return null
    return Object.fromEntries((j.data || []).map((x: { name: string; status: EstadoMeta }) => [x.name, x.status]))
  } catch { return null }
}

/** Envía una plantilla aprobada por el número de Academy. */
export async function enviarPlantilla(telefono: string, p: Plantilla, valores: Record<string, string>): Promise<{ ok: boolean; error?: string }> {
  if (esTelefonoDemo(telefono)) return ENVIO_DEMO // demo: nunca se envía nada real (migración 094)
  const token = process.env.ACADEMY_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN, phone = process.env.ACADEMY_WA_PHONE_ID
  if (!phone) return { ok: false, error: 'Falta el número propio de Academy (ACADEMY_WA_PHONE_ID).' }
  const parametros = variablesDe(p.texto).map((k) => ({ type: 'text', text: (valores[k] || '—').replace(/[\n\r\t]+/g, ' ').slice(0, 900) }))
  const r = await fetch(`https://graph.facebook.com/v22.0/${phone}/messages?access_token=${token}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: telefono.replace(/\D/g, ''), type: 'template', template: { name: p.nombre, language: { code: 'es' }, components: parametros.length ? [{ type: 'body', parameters: parametros }] : [] } }),
  }).then((x) => x.json()).catch((e) => ({ error: { message: String(e) } }))
  return r.error ? { ok: false, error: r.error.message } : { ok: true }
}

/** Valores de las variables de una plantilla para esta persona: todo sale de la base (curso, fecha, precio publicado). */
export async function valoresPlantilla(db: ReturnType<typeof getServiceClient>, lead: { nombre: string; curso_id: string | null; id: string }): Promise<Record<string, string>> {
  const v: Record<string, string> = { nombre: (lead.nombre || '').split(' ')[0] }
  if (!lead.curso_id) return v
  const { data: c } = await db.from('academy_cursos').select('*').eq('id', lead.curso_id).single()
  if (!c) return v
  const cc = await completar(c as Curso)
  const f = proximaFecha(cc.fechas)
  const { data: insc } = await db.from('academy_inscripciones').select('monto,estado').eq('lead_id', lead.id).eq('curso_id', lead.curso_id).maybeSingle()
  const vig = precioVigenteDe(cc).vigente
  const precio = insc?.monto != null && ['pagada', 'asistio'].includes(insc.estado) ? Number(insc.monto) : vig ? totalTarjeta(Number(vig.precio), Number(c.recargo_tarjeta_pct) || 0) : null
  return { ...v, curso: c.titulo, marca: '', fecha: f ? fechaLarga(f.inicio) : '', hora: f ? horaCorta(f.inicio) : '', lugar: f?.lugar || c.lugar || '', precio: precio != null ? dinero(precio) : '' }
}

/** Plantilla de Academy que corresponde a cada tipo de seguimiento automático (para quien no escribió en 24 h). */
export const PLANTILLA_DE_SEGUIMIENTO: Record<string, string> = {
  bienvenida: 'academy_recordatorio_pagos', recordatorio_pago: 'academy_recordatorio_pagos', empuje_cierre: 'academy_recordatorio_pagos',
  pago_confirmado: 'academy_pago_confirmado', recordatorio_curso: 'academy_recordatorio_curso', post_curso: 'academy_post_curso',
}
