// Registro de un dueño de terreno que llega por la landing /aportantes. Un solo lugar para las dos rutas que lo usan:
//   /api/publico/aportantes              → contacto simple (botón de WhatsApp);
//   /api/publico/aportantes/precalificar → consulta del predio y veredicto.
// Crea o actualiza el lead por teléfono, deja en Notas el resumen «Campo: valor» y en Actividad de dónde vino (regla G), y avisa a Meta
// por la API de Conversiones con el mismo event_id del Pixel (los contactos de prueba no se avisan).
import type { NextRequest } from 'next/server'
import { after } from 'next/server'
import { extraerCodigo } from '@/lib/marketing/atribucion'
import { extraerRefPersonal } from '@/lib/redes-lead'
import { unirTelefonoDeRedes } from '@/lib/redes-lead-servidor'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { ipDe } from '@/lib/limite-peticiones'
import { appUrl, whatsappRedes } from '@/lib/empresa'
import { avisarError, resumirError } from '@/lib/errores'
import { MENSAJE_APORTANTES, PALABRA_APORTANTES } from '@/lib/aportantes-embudo'
import type { Precalificacion } from '@/lib/aportantes-precalificacion'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
export const ETIQUETA_VEREDICTO = { califica: 'CALIFICA: pasa a reunión, videollamada o visita', revision: 'EN REVISIÓN: lo mira el equipo', no_califica: 'NO CALIFICA' } as const

export interface Consulta { entrada?: string; clave?: string | null; lat?: number | null; lon?: number | null }
export interface Resultado { status: number; json: Record<string, unknown> }

export async function registrarAportante(request: NextRequest, b: Record<string, unknown>, extra: { precal?: Precalificacion; consulta?: Consulta } = {}): Promise<Resultado> {
  const wa = `https://wa.me/${whatsappRedes()}?text=${encodeURIComponent(MENSAJE_APORTANTES)}`
  if (b.sitio) return { status: 200, json: { ok: true, wa } }
  const nombre = t(b.nombre, 120), telefono = t(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return { status: 400, json: { error: 'Escribe tu nombre y un WhatsApp válido.' } }
  if (!b.consentimiento) return { status: 400, json: { error: 'Necesitamos tu autorización para contactarte.' } }

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const fuenteUtm = t(utm.utm_source, 40).toLowerCase()
  const source = /instagram|\big\b/.test(fuenteUtm) ? 'instagram' : /facebook|\bfb\b|meta/.test(fuenteUtm) ? 'facebook' : 'sitio_web'
  const config = (b.config && typeof b.config === 'object' ? b.config : {}) as Record<string, unknown>
  const zona = t(config.zona, 120)
  const f = extra.precal?.ficha
  const m2 = Math.round(f?.area_m2 || Number(String(config.m2 ?? '').replace(',', '.'))) || null
  const c = extra.consulta
  const coords = c?.lat != null && c?.lon != null ? `${Number(c.lat).toFixed(6)}, ${Number(c.lon).toFixed(6)}` : ''
  const v = extra.precal?.veredicto
  const notas = [
    ['Origen', `Página para aportantes de terreno · ${t(b.origen, 80) || 'Contacto'}`],
    ['Palabra', PALABRA_APORTANTES],
    ['Dónde está el terreno', zona || f?.parroquia || ''], ['Tamaño del terreno', m2 ? `${m2} m²` : ''],
    ['Número de predio o clave catastral', f?.clave || t(c?.clave, 20)], ['Lo que escribió para buscar (enlace, predio o dirección)', t(c?.entrada, 400)], ['Coordenadas', coords],
    ['Zonificación', f?.zonificacion || ''], ['Pisos permitidos', f?.pisos != null ? String(f.pisos) : ''], ['Uso del suelo', f?.uso || ''],
    ['Precalificación', v ? ETIQUETA_VEREDICTO[v] : ''], ['Motivo', extra.precal ? extra.precal.motivos.join(' ') : ''],
    ['Para el equipo', extra.precal ? extra.precal.notasEquipo.join(' ') : ''],
    ['Campaña', t(utm.utm_campaign, 80)],
  ].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`).join('\n')
  try {
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    if (extraerRefPersonal(utm.utm_content)) await unirTelefonoDeRedes(telefono, String(utm.utm_content), db).catch(() => null)
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120) || null, source,
      // «Aportante de terreno» es lo que el clasificador reconoce como familia aporte_terreno (lib/clasificacion.ts).
      servicio_detalle: 'Aportante de terreno: quiere aportar su terreno a un proyecto de 321',
      ...(zona || f?.parroquia ? { ubicacion_proyecto: zona || f?.parroquia } : {}), ...(m2 ? { metros_cuadrados: m2 } : {}), tiene_terreno: true,
      notas, stage: 'nuevo', temperature: v === 'califica' ? 'caliente' : v === 'no_califica' ? 'frio' : 'tibio',
      agent_id: adm?.[0]?.id ?? undefined, anuncio_id: t(utm.utm_content || utm.ad_id, 25) || undefined, pieza_codigo: extraerCodigo(utm.utm_content) ?? undefined, pieza_via: 'enlace',
    })
    await createActivity({
      lead_id: lead.id, type: 'nota',
      description: `${isNew ? 'Nuevo contacto' : 'Volvió a escribir'} desde la página para aportantes de terreno (${t(b.origen, 80) || 'contacto'}).${v ? ` Precalificación: ${ETIQUETA_VEREDICTO[v]}. ${extra.precal!.motivos.join(' ')}` : ` Mensaje: ${MENSAJE_APORTANTES}`}`,
      metadata: { pagina: 'aportantes', origen: t(b.origen, 80), utm, config: { zona, m2 }, precalificacion: extra.precal ? { veredicto: v, motivos: extra.precal.motivos, notas_equipo: extra.precal.notasEquipo, ficha: f } : null, consulta: c || null, sesion: t(b.sesion, 36) || null, anonimo: t(b.anonimo, 40) || null },
    }).catch(() => undefined)
    if (!(lead as { es_prueba?: boolean }).es_prueba) after(async () => {
      await enviarEventoMeta({
        evento: v === 'califica' ? 'LeadCalificado' : 'Lead', eventId: t(b.event_id, 80) || `apor-${lead.id}`, url: `${appUrl()}/aportantes`, email: t(b.email, 120) || null, telefono, nombre,
        fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 200) || null, ip: ipDe(request), ua: request.headers.get('user-agent'),
        contenido: 'Aportantes de terreno', contenidoId: 'aportantes', pixelId: process.env.LANDINGS_PIXEL_ID || process.env.META_PIXEL_ID, categoria: 'aportantes',
      })
    })
    return { status: 200, json: { ok: true, wa, lead_id: lead.id } }
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/aportantes', 'POST')).catch(() => undefined)
    return { status: 500, json: { error: 'No pudimos registrar tus datos.', wa } }
  }
}
