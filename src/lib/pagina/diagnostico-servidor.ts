// Diagnóstico gratis con IA (doc 35 §21), lado del servidor: pedirlo a CREATOR, recibir el aviso de que está listo y armar el
// siguiente paso (sesión para revisarlo con precio según el perfil, o el anticipo del paquete).
import { getServiceClient } from '@/lib/supabase'
import { createActivity } from '@/lib/leads-service'
import { notificar, enviarWhatsApp } from '@/lib/notificar'
import { landingsUrl } from '@/lib/empresa'
import { leerPagina } from './servidor'
import { nuevaReferenciaCompra } from './compras'
import { DIAGNOSTICO_IA, anticipo, precioRevision, type PaqueteDiagnostico, type Perfil } from './diagnostico'
import type { VisitantePase } from './acceso'

const db = () => getServiceClient()

/** Lo que CREATOR devuelve cuando el diagnóstico está listo (se guarda en la compra del diagnóstico). */
export interface DatosCreator {
  levantamiento?: string
  formulario?: string
  propuesta?: string
  numero?: string
  recomendado?: string
  anticipo_pct?: number
  paquetes?: PaqueteDiagnostico[]
  perfil?: Perfil
  error?: string
}
type CompraDiagnostico = { id: string; estado: string; detalle: { creator?: DatosCreator } & Record<string, unknown>; created_at: string }

/** El diagnóstico de esta persona (por su WhatsApp, aunque se haya registrado más de una vez): uno por persona. */
export async function diagnosticoDelVisitante(v: VisitantePase): Promise<CompraDiagnostico | null> {
  const { data: mismos } = await db().from('pagina_visitantes').select('id').eq('telefono', v.telefono).limit(20)
  const ids = (mismos || []).map((x) => x.id)
  const { data } = await db().from('pagina_compras').select('id,estado,detalle,created_at').in('visitante_id', ids.length ? ids : [v.id])
    .eq('codigo', DIAGNOSTICO_IA).order('created_at', { ascending: false }).limit(1)
  return (data?.[0] as CompraDiagnostico) || null
}

/** Pide el diagnóstico a CREATOR y devuelve el enlace del formulario. Si ya lo pidió, el mismo enlace (o su propuesta). */
export async function iniciarDiagnostico(v: VisitantePase, idioma: 'es' | 'en') {
  const previo = await diagnosticoDelVisitante(v)
  if (previo?.detalle.creator?.propuesta) return { url: previo.detalle.creator.propuesta, compra: previo.id, listo: true }
  if (previo?.detalle.creator?.formulario) return { url: previo.detalle.creator.formulario, compra: previo.id, listo: false }

  const { pagina } = await leerPagina(v.pagina_slug)
  const clave = process.env.CREATOR_WEBHOOK_SECRET
  if (!pagina || !clave) throw new Error('El diagnóstico no está disponible por ahora. Escríbenos por WhatsApp.')
  const compra = previo || (await db().from('pagina_compras').insert({
    visitante_id: v.id, codigo: DIAGNOSTICO_IA, detalle: { gratis: true }, monto: 0, forma: 'manual', estado: 'pagado',
    referencia: nuevaReferenciaCompra(), pagado_at: new Date().toISOString(),
  }).select('id,estado,detalle,created_at').single()).data as CompraDiagnostico | null
  if (!compra) throw new Error('No se pudo preparar tu diagnóstico.')

  const r = await fetch(`${pagina.ajustes.diagnostico.creator_url}/api/publico/autoservicio`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-webhook-secret': clave },
    body: JSON.stringify({ nombre: v.nombre, empresa: '', telefono: v.telefono, email: v.email || '', idioma, ref: compra.id, retorno: `${landingsUrl()}/${v.pagina_slug}`, crm_lead_id: v.lead_id }),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => null)
  const j = (await r?.json().catch(() => null)) as { levantamiento_id?: string; formulario?: string } | null
  if (!r?.ok || !j?.formulario) {
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'No se pudo abrir un diagnóstico', detalle: `${v.nombre} · CREATOR respondió ${r?.status ?? 'sin conexión'}.`, enlace: '/marketing/mi-pagina' }).catch(() => undefined)
    throw new Error('No pudimos abrir tu diagnóstico. Inténtalo en unos minutos o escríbenos por WhatsApp.')
  }
  await db().from('pagina_compras').update({ detalle: { ...compra.detalle, creator: { levantamiento: j.levantamiento_id, formulario: j.formulario } } }).eq('id', compra.id)
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: 'Empezó su diagnóstico gratis con IA desde la página personal.' }).catch(() => undefined)
  return { url: j.formulario, compra: compra.id, listo: false }
}

/** CREATOR avisa que el diagnóstico está listo (o que falló): se entrega por WhatsApp y queda en sus compras. */
export async function recibirDiagnostico(b: { ref: string; ok: boolean } & DatosCreator) {
  const { data: c } = await db().from('pagina_compras').select('*, pagina_visitantes(nombre,telefono,lead_id,pagina_slug)').eq('id', b.ref).eq('codigo', DIAGNOSTICO_IA).maybeSingle()
  if (!c) return { ok: false, error: 'Compra no encontrada' }
  const v = c.pagina_visitantes as { nombre: string; telefono: string; lead_id: string | null; pagina_slug: string }
  const previo = (c.detalle?.creator || {}) as DatosCreator
  if (!b.ok || !b.propuesta) {
    await db().from('pagina_compras').update({ estado: 'error_entrega', error: (b.error || 'El análisis falló').slice(0, 500), detalle: { ...c.detalle, creator: { ...previo, error: b.error } } }).eq('id', c.id)
    await notificar({ nivel: 'importante', departamento: 'ventas', titulo: 'Diagnóstico con IA sin terminar', detalle: `${v.nombre}: ${b.error || 'el análisis falló'}.\nCórrelo de nuevo en CREATOR y envíale la propuesta.`, enlace: v.lead_id ? `/leads/${v.lead_id}` : '/marketing/mi-pagina' }).catch(() => undefined)
    return { ok: true }
  }
  const paquetes = (b.paquetes || []).filter((p) => p && p.nivel && Number(p.setup_total) >= 0).map((p) => ({ nivel: String(p.nivel).slice(0, 20), nombre: String(p.nombre).slice(0, 120), setup_total: Number(p.setup_total) || 0, mensual_total: Number(p.mensual_total) || 0, semanas: Number(p.semanas) || 0 }))
  const creator: DatosCreator = {
    ...previo, propuesta: b.propuesta, numero: b.numero, recomendado: b.recomendado, anticipo_pct: Number(b.anticipo_pct) || 50, paquetes,
    perfil: { equipo: String(b.perfil?.equipo || ''), inversion: String(b.perfil?.inversion || '') },
  }
  await db().from('pagina_compras').update({ estado: 'entregado', entregado_at: new Date().toISOString(), archivo: b.propuesta, error: null, detalle: { ...c.detalle, creator } }).eq('id', c.id)

  const { pagina } = await leerPagina(v.pagina_slug)
  const sesion = pagina ? precioRevision(creator.perfil, pagina.ajustes.diagnostico) : null
  const rec = paquetes.find((p) => p.nivel === creator.recomendado) || paquetes[0]
  const siguiente = `${landingsUrl()}/${v.pagina_slug}?diagnostico=${c.id}`
  const resumen = rec ? `Recomendado: ${rec.nombre}, $${rec.setup_total} de implementación (anticipo $${anticipo(rec, creator.anticipo_pct || 50)}) y $${rec.mensual_total} al mes.` : ''
  if (v.lead_id) await createActivity({ lead_id: v.lead_id, type: 'nota', description: `Recibió su diagnóstico con IA (${b.numero || 'CREATOR'}): ${b.propuesta}\n${resumen}${sesion ? `\nSesión para revisarlo: $${sesion.precio} (${sesion.por}).` : ''}` }).catch(() => undefined)
  await notificar({ nivel: 'info', departamento: 'ventas', titulo: 'Diagnóstico con IA entregado', detalle: `${v.nombre} · ${resumen}`, enlace: v.lead_id ? `/leads/${v.lead_id}` : '/marketing/mi-pagina' }).catch(() => undefined)
  await enviarWhatsApp(v.telefono, `${v.nombre.split(' ')[0]}, tu diagnóstico está listo: ${b.propuesta}\nCuando lo revises, aquí contratas o agendas una sesión conmigo para verlo juntos: ${siguiente}`,
    { phoneId: process.env.ACADEMY_WA_PHONE_ID, token: process.env.ACADEMY_WA_TOKEN, plantilla: false }).catch(() => undefined)
  return { ok: true }
}

/** Lo que la persona ve en «Tu diagnóstico»: el enlace, los paquetes con su anticipo y el precio de la sesión para su perfil. */
export async function siguientePaso(v: VisitantePase) {
  const c = await diagnosticoDelVisitante(v)
  const cr = c?.detalle.creator
  if (!c || !cr) return { estado: 'sin_diagnostico' as const }
  if (!cr.propuesta) return { estado: (cr.error ? 'error' : 'en_curso') as 'error' | 'en_curso', formulario: cr.formulario || null }
  const { pagina } = await leerPagina(v.pagina_slug)
  const pct = cr.anticipo_pct || 50
  return {
    estado: 'listo' as const, compra: c.id, propuesta: cr.propuesta, recomendado: cr.recomendado || null, anticipo_pct: pct,
    paquetes: (cr.paquetes || []).map((p) => ({ ...p, anticipo: anticipo(p, pct) })),
    revision: pagina ? precioRevision(cr.perfil, pagina.ajustes.diagnostico).precio : null,
  }
}
