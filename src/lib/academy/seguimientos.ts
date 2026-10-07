// Seguimientos de Academy: se programan desde plantillas editables (`academy_secuencias`) y los envía
// el cron de Academy por WhatsApp. Es una cola propia: no usa `scheduled_follow_ups` de INMO.
import { getServiceClient } from '@/lib/supabase'
import { enviarWhatsApp } from '@/lib/notificar'
import { fechaLarga, getMarca, horaCorta, registrar } from './servidor'
import { dinero } from './precios'
import { enviarPlantilla, estadosEnMeta, getPlantillas, PLANTILLA_DE_SEGUIMIENTO, plantillasActivas, rellenar, valoresPlantilla } from './plantillas'

const db = () => getServiceClient()

/** WhatsApp de Academy: número propio (ACADEMY_WA_PHONE_ID / ACADEMY_WA_TOKEN) si existe. Solo escribe dentro de la ventana de 24 h que abre la
 *  persona al escribir primero (costo cero). Nunca cae a la plantilla de 321: las plantillas de Academy las envía `enviarVencidos` (fase de seguimiento). */
export const enviarAcademy = (telefono: string, texto: string) =>
  enviarWhatsApp(telefono, texto, { phoneId: process.env.ACADEMY_WA_PHONE_ID || undefined, token: process.env.ACADEMY_WA_TOKEN || undefined, plantilla: false })

export interface ContextoMensaje {
  nombre?: string; curso?: string; marca?: string; etapa?: string; link_pago?: string
  lugar?: string; hora?: string; fecha?: string; precio?: string; siguiente_paso?: string
}

export function armarMensaje(plantilla: string, c: ContextoMensaje) {
  const mapa: Record<string, string> = {
    nombre: (c.nombre || '').split(' ')[0] || 'hola', curso: c.curso || '', marca: c.marca || '', etapa: c.etapa || '',
    link_pago: c.link_pago || '', lugar: c.lugar || 'por confirmar', hora: c.hora || 'por confirmar', fecha: c.fecha || '', precio: c.precio || '', siguiente_paso: c.siguiente_paso || '',
  }
  return plantilla.replace(/\{(\w+)\}/g, (_, k) => mapa[k] ?? '').replace(/ {2,}/g, ' ').trim()
}

/** Programa las plantillas ligadas a un evento (inscripción, pago, inicio o fin del curso) para una persona. */
export async function programar(evento: 'inscripcion' | 'pago' | 'inicio_curso' | 'fin_curso', leadId: string, cursoId: string, base: Date, ctx: ContextoMensaje, omitir: string[] = []) {
  const { data: secuencias } = await db().from('academy_secuencias').select('*').eq('evento', evento).eq('activa', true)
  const filas = (secuencias || []).filter((s) => !omitir.includes(s.tipo)).map((s) => ({
    lead_id: leadId, curso_id: cursoId, tipo: s.tipo, mensaje: armarMensaje(s.mensaje, ctx),
    programado_at: new Date(base.getTime() + s.desfase_minutos * 60000).toISOString(),
  })).filter((f) => new Date(f.programado_at).getTime() > Date.now() - 60000)
  if (filas.length) await db().from('academy_seguimientos').insert(filas)
  return filas.length
}

/** Cancela lo pendiente de un tipo (por ejemplo, los empujes de pago cuando la persona ya pagó). */
export async function cancelarPendientes(leadId: string, cursoId: string | null, tipos: string[]) {
  let q = db().from('academy_seguimientos').update({ estado: 'cancelado' }).eq('lead_id', leadId).eq('estado', 'pendiente').in('tipo', tipos)
  if (cursoId) q = q.eq('curso_id', cursoId)
  await q
}

/** Envía los seguimientos vencidos. Lo llama el cron; se limita el lote y se pausa entre mensajes. */
export async function enviarVencidos(max = 20) {
  const { data: pend } = await db().from('academy_seguimientos').select('*, academy_leads(nombre,telefono,etapa)')
    .eq('estado', 'pendiente').lte('programado_at', new Date().toISOString()).order('programado_at').limit(max)
  let enviados = 0, fallidos = 0
  // Fase de seguimiento (apagada por defecto): solo se usan plantillas de Academy que Meta ya aprobó.
  const fase = plantillasActivas() && (pend || []).length ? { plantillas: await getPlantillas(), estados: await estadosEnMeta() } : null
  for (const s of pend || []) {
    const lead = (s as { academy_leads?: { telefono?: string; etapa?: string } }).academy_leads
    if (!lead?.telefono || lead.etapa === 'perdido' || lead.etapa === 'otro_nivel') { await db().from('academy_seguimientos').update({ estado: 'cancelado' }).eq('id', s.id); continue }
    let r: { ok: boolean; error?: string; sinVentana?: boolean } = await enviarAcademy(lead.telefono, s.mensaje).catch((e) => ({ ok: false, error: String(e), sinVentana: false }))
    let texto = s.mensaje as string, plantillaUsada: string | undefined
    if (!r.ok && r.sinVentana && fase) {
      const p = fase.plantillas.find((x) => x.nombre === PLANTILLA_DE_SEGUIMIENTO[s.tipo])
      if (p && fase.estados?.[p.nombre] === 'APPROVED') {
        const valores = await valoresPlantilla(db(), { id: s.lead_id, nombre: (s as { academy_leads?: { nombre?: string } }).academy_leads?.nombre || '', curso_id: s.curso_id })
        r = await enviarPlantilla(lead.telefono, p, valores); texto = rellenar(p.texto, valores); plantillaUsada = p.nombre
      }
    }
    await db().from('academy_seguimientos').update(r.ok
      ? { estado: 'enviado', enviado_at: new Date().toISOString() }
      : { estado: 'fallido', error: (r.error || 'error').slice(0, 300) }).eq('id', s.id)
    if (r.ok) { enviados++; await registrar(s.lead_id, 'mensaje_out', texto, { seguimiento: s.tipo, ...(plantillaUsada ? { plantilla: plantillaUsada } : {}) }); await db().from('academy_leads').update({ ultimo_contacto: new Date().toISOString() }).eq('id', s.lead_id) }
    else fallidos++
    await new Promise((res) => setTimeout(res, 400))
  }
  return { enviados, fallidos, revisados: (pend || []).length }
}

/** Contexto para los mensajes de una inscripción. */
export async function contextoDeInscripcion(cursoTitulo: string, opts: { nombre: string; etapaNombre?: string; link?: string; lugar?: string | null; inicio?: string | null; precio?: number | null; siguiente_paso?: string }): Promise<ContextoMensaje> {
  const marca = await getMarca()
  return {
    nombre: opts.nombre, curso: cursoTitulo, marca: marca.nombre, etapa: opts.etapaNombre, link_pago: opts.link,
    lugar: opts.lugar || undefined, hora: horaCorta(opts.inicio), fecha: fechaLarga(opts.inicio),
    precio: opts.precio != null ? dinero(opts.precio) : undefined, siguiente_paso: opts.siguiente_paso,
  }
}
