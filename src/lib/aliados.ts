// Programa de aliados (landing /aliados): inmobiliarias, corredores, lotizadoras y arquitectos que traen clientes a 321.
// Un solo lugar para las dos rutas públicas:
//   /api/publico/aliados          → el aliado se registra (tabla `aliados`, sql/119). NO se crea lead: el aliado no es cliente y no
//                                   debe recibir el seguimiento de ventas.
//   /api/publico/aliados/referido → el aliado registra a un cliente. Regla de Byron: «un aliado por cliente: el primero que lo registra
//                                   en el CRM». Si el cliente ya estaba en el CRM, no se le asigna aliado (y no se dice nada del cliente).
import { getServiceClient } from '@/lib/supabase'
import { createActivity, findLeadByPhone, upsertLeadByPhone } from '@/lib/leads-service'
import { normalizarTelefono } from '@/lib/setter-redes'
import { whatsappRedes } from '@/lib/empresa'
import { avisarError, resumirError } from '@/lib/errores'
import programa from '@/data/aliados-programa.json'

export { SLUG_ALIADOS } from '@/lib/aliados-embudo'
import { SLUG_ALIADOS } from '@/lib/aliados-embudo'
export const MENSAJE_ALIADOS = programa.mensaje_whatsapp
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const enlaceWa = () => `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(MENSAJE_ALIADOS)}`
export interface Resultado { status: number; json: Record<string, unknown> }
type Aliado = { id: string; nombre: string; empresa: string | null }

const TIPOS = new Set(programa.tipos.map((x) => x.clave))
const sinTabla = (e: unknown) => /aliados|aliado_id|schema cache|does not exist/i.test(String((e as { message?: string })?.message ?? e))

/** El aliado por su WhatsApp (formato 593…). null si no está o si la tabla aún no existe. */
export async function aliadoPorTelefono(telefono: string): Promise<Aliado | null> {
  const { data, error } = await getServiceClient().from('aliados').select('id, nombre, empresa').eq('telefono', telefono).limit(1)
  if (error) throw error
  return (data?.[0] as Aliado) ?? null
}

export async function registrarAliado(b: Record<string, unknown>): Promise<Resultado> {
  const wa = enlaceWa()
  if (b.sitio) return { status: 200, json: { ok: true, wa } }
  const nombre = t(b.nombre, 120), telefono = normalizarTelefono(b.telefono)
  if (!nombre || !telefono) return { status: 400, json: { error: 'Escribe tu nombre y un WhatsApp válido.' } }
  if (!b.consentimiento) return { status: 400, json: { error: 'Necesitamos tu autorización para contactarte.' } }
  const config = (b.config && typeof b.config === 'object' ? b.config : {}) as Record<string, unknown>
  const tipoPedido = t(b.tipo ?? config.tipo, 20)
  const fila = {
    nombre, telefono, empresa: t(b.empresa ?? config.empresa, 120) || null, email: t(b.email, 120) || null,
    tipo: TIPOS.has(tipoPedido) ? tipoPedido : 'otro', origen: `Página /aliados · ${t(b.origen, 80) || 'Registro'}`,
    utm: b.utm && typeof b.utm === 'object' ? b.utm : null,
  }
  try {
    const db = getServiceClient()
    const ya = await aliadoPorTelefono(telefono)
    // Si ya estaba, solo se completan los datos que falten: nunca se pisa lo que el equipo corrigió.
    if (ya) {
      const { data: actual } = await db.from('aliados').select('empresa, email').eq('id', ya.id).limit(1)
      const a = (actual?.[0] ?? {}) as { empresa?: string | null; email?: string | null }
      const cambios = { ...(!a.empresa && fila.empresa ? { empresa: fila.empresa } : {}), ...(!a.email && fila.email ? { email: fila.email } : {}) }
      if (Object.keys(cambios).length) await db.from('aliados').update({ ...cambios, updated_at: new Date().toISOString() }).eq('id', ya.id)
      return { status: 200, json: { ok: true, wa, nuevo: false } }
    }
    const { error } = await db.from('aliados').insert(fila)
    if (error) throw error
    return { status: 200, json: { ok: true, wa, nuevo: true } }
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/aliados', 'POST')).catch(() => undefined)
    return { status: 500, json: { error: sinTabla(e) ? 'El registro de aliados aún no está abierto. Escríbenos por WhatsApp.' : 'No pudimos registrar tus datos.', wa } }
  }
}

export async function registrarReferido(b: Record<string, unknown>): Promise<Resultado> {
  const wa = enlaceWa()
  if (b.sitio) return { status: 200, json: { ok: true, estado: 'registrado' } }
  const telAliado = normalizarTelefono(b.aliado_telefono)
  const nombre = t(b.nombre, 120), telefono = normalizarTelefono(b.telefono)
  if (!telAliado) return { status: 400, json: { error: 'Escribe el WhatsApp con el que te registraste como aliado.' } }
  if (!nombre || !telefono) return { status: 400, json: { error: 'Escribe el nombre y un WhatsApp válido de tu cliente.' } }
  if (telefono === telAliado) return { status: 400, json: { error: 'El WhatsApp del cliente no puede ser el tuyo.' } }
  if (!b.consentimiento) return { status: 400, json: { error: 'Confirma que tu cliente aceptó que 321 lo contacte.' } }
  const interes = programa.intereses.find((x) => x.clave === t(b.interes, 20)) ?? programa.intereses[programa.intereses.length - 1]
  const detalle = t(b.detalle, 400)
  try {
    const aliado = await aliadoPorTelefono(telAliado)
    if (!aliado) return { status: 404, json: { error: 'Ese WhatsApp no está registrado como aliado. Regístrate primero (arriba) y vuelve a intentarlo.' } }
    const quien = aliado.empresa ? `${aliado.nombre} (${aliado.empresa})` : aliado.nombre

    const existente = await findLeadByPhone(telefono)
    if (existente) {
      const suyo = (existente as { aliado_id?: string | null }).aliado_id === aliado.id
      // Queda en la Actividad del cliente que este aliado intentó registrarlo (para el equipo), sin contarle nada al aliado.
      if (!suyo) await createActivity({ lead_id: existente.id, type: 'nota', description: `El aliado ${quien} intentó registrar a este cliente desde /aliados, pero ya estaba en el CRM: no se le asigna (regla: el primero que lo registra).`, metadata: { pagina: SLUG_ALIADOS, aliado_id: aliado.id, interes: interes.clave, detalle } }).catch(() => undefined)
      return { status: 200, json: { ok: true, estado: suyo ? 'ya_tuyo' : 'ya_existia' } }
    }

    const servicio = interes.clave === 'otro' ? `Otro: ${detalle || 'por definir con el cliente'}` : interes.servicio
    const notas = [
      ['Origen', `Aliado · ${quien}`], ['Qué busca', interes.nombre], ['Lo que contó el aliado', detalle], ['Correo del cliente', t(b.email, 120)],
    ].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`).join('\n')
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    const { lead } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120) || null, source: 'referido', servicio_detalle: servicio, notas, stage: 'nuevo', temperature: 'tibio',
      agent_id: adm?.[0]?.id ?? undefined,
    })
    // Sin la migración 119 el lead entra igual (el aliado queda en Notas); con ella, queda ligado para pagar la comisión.
    const { error: errLiga } = await db.from('leads').update({ aliado_id: aliado.id, aliado_at: new Date().toISOString() }).eq('id', lead.id)
    if (errLiga) console.error('[aliados] no se pudo ligar el aliado al lead', errLiga.message)
    await createActivity({
      lead_id: lead.id, type: 'nota',
      description: `Cliente referido por el aliado ${quien} desde la página /aliados. Busca: ${interes.nombre}.${detalle ? ` Lo que contó el aliado: ${detalle}` : ''}`,
      metadata: { pagina: SLUG_ALIADOS, aliado_id: aliado.id, interes: interes.clave, detalle, utm: b.utm ?? null },
    }).catch(() => undefined)
    return { status: 200, json: { ok: true, estado: 'registrado' } }
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/aliados/referido', 'POST')).catch(() => undefined)
    return { status: 500, json: { error: sinTabla(e) ? 'El registro de aliados aún no está abierto. Escríbenos por WhatsApp.' : 'No pudimos registrar a tu cliente.', wa } }
  }
}
