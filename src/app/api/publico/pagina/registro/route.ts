// Registro desde la página personal (doc 35 §4): califica con los cortes del panel (sin IA), verifica el RUC en el SRI,
// crea o actualiza el lead (etiqueta «aiuda»: así la cadencia de 321 no le escribe) y, si está activa, manda el código por WhatsApp.
// En vista previa (?vp=) no guarda nada (regla J). Lista blanca de campos, trampa para bots y límite por IP.
import { extraerCodigo } from '@/lib/marketing/atribucion'
import { NextRequest, NextResponse, after } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { enviarEventoMeta } from '@/lib/academy/capi'
import { pixelDePagina } from '@/lib/pagina/base'
import { esReels, pixelReels } from '@/lib/pagina/reels'
import { normalizarTelefono } from '@/lib/academy/servidor'
import { consultarSRI } from '@/lib/municipio'
import { notificar } from '@/lib/notificar'
import { limitar, ipDe } from '@/lib/limite-peticiones'
import { landingsUrl } from '@/lib/empresa'
import { calificar, normalizarRespuestas, rucConForma } from '@/lib/pagina/calificacion'
import { datosPublicos, leerPagina, redDe, sumarEvento } from '@/lib/pagina/servidor'
import { enviarCodigo, hashCodigo, nuevoCodigo, plantillaCodigo, VIGENCIA_MIN } from '@/lib/pagina/codigo'
import { PERFILES, type Perfil } from '@/lib/pagina/tipos'
import { crearPase } from '@/lib/pagina/acceso'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const ETIQUETA_PERFIL: Record<Perfil, string> = { constructor: 'Constructor', agente: 'Agente inmobiliario', empresario: 'Dueño de negocio / empresario', inversionista: 'Inversionista', otro: 'Otro' }

/** El SRI a veces tarda: se espera como máximo 8 s y, si no responde, el RUC queda «sin verificar» (nunca se inventa). */
async function sri(ruc: string) {
  return Promise.race([consultarSRI(ruc).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 8000))])
}

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'pagina-registro', 6, 10 * 60_000)
  if (limite) return limite
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return NextResponse.json({ ok: true, califica: false })
  const slug = t(b.slug, 60).toLowerCase()
  const { pagina } = await leerPagina(slug)
  if (!pagina) return NextResponse.json({ error: 'Página no disponible.' }, { status: 404 })
  const vistaPrevia = !!b.vp && b.vp === pagina.token_vista_previa
  if (!pagina.publicada && !vistaPrevia) return NextResponse.json({ error: 'Página no disponible.' }, { status: 404 })

  const idioma = b.idioma === 'en' ? 'en' : 'es'
  const perfil: Perfil = PERFILES.includes(b.perfil) ? b.perfil : 'otro'
  const respuestas = normalizarRespuestas(b.respuestas)
  // Compra directa (producto de precio fijo, p. ej. el kit de reels): solo los datos para la compra. No pasa por el filtro del sistema
  // ni por el código de WhatsApp (el pago confirma a la persona) y no cuenta como lead calificado.
  const compra = /^[A-Z0-9_]{2,40}$/.test(String(b.compra || '')) ? String(b.compra) : null
  const cal = calificar(perfil, respuestas, pagina.ajustes.cortes)
  const califica = compra ? false : cal.califica
  const motivo = compra ? `Compra directa: ${compra}` : cal.motivo
  const publicos = await datosPublicos(slug, vistaPrevia ? pagina.token_vista_previa : null)
  const wa = publicos?.whatsapp ? `https://wa.me/${publicos.whatsapp}?text=${encodeURIComponent(`${pagina.ajustes.mensaje_whatsapp} (Ref: P-${slug}-registro)`)}` : undefined
  if (vistaPrevia) return NextResponse.json({ ok: true, vista_previa: true, califica, motivo, wa })

  const nombre = t(b.nombre, 120), telefono = normalizarTelefono(t(b.telefono, 24)), email = t(b.email, 120) || null
  if (!nombre || telefono.length < 9) return NextResponse.json({ error: idioma === 'es' ? 'Escribe tu nombre y un WhatsApp válido.' : 'Please enter your name and a valid WhatsApp.' }, { status: 400 })
  if (!b.consentimiento) return NextResponse.json({ error: idioma === 'es' ? 'Necesitamos tu autorización para contactarte.' : 'We need your consent to contact you.' }, { status: 400 })

  const ruc = t(b.ruc, 20).replace(/\D/g, '')
  const datosSri = ruc && rucConForma(ruc) ? await sri(ruc) : null
  const rucVerificado = !ruc ? null : datosSri ? true : rucConForma(ruc) ? null : false
  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const red = redDe(t(utm.utm_source, 40), request.headers.get('referer'))
  const empresa = t(b.empresa, 120), solucionar = t(b.solucionar, 500)
  const db = getServiceClient()

  // Lead en el CRM. Notas = resumen «Campo: valor» (regla G); la etiqueta «aiuda» lo deja fuera de la cadencia de 321.
  const notas = [
    ['Origen', 'Página personal de Byron'], ...(compra ? [['Quiere comprar', compra]] : [['Perfil', ETIQUETA_PERFIL[perfil]], ['Califica', califica ? 'Sí' : 'No'], ['Motivo', motivo]]),
    ['Quiere solucionar', solucionar], ['Empresa', datosSri?.razon_social || empresa], ['RUC', ruc ? `${ruc}${rucVerificado ? ' (verificado en el SRI)' : rucVerificado === false ? ' (no válido)' : ' (sin verificar)'}` : ''],
    ['Red', red], ['Campaña', t(utm.utm_campaign, 80)], ['Llegó por', t(b.origen, 40)],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')
  const source = red === 'instagram' ? 'instagram' : red === 'facebook' ? 'facebook' : 'sitio_web'
  const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)

  try {
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email, source, service_type: 'consultoria', servicio_detalle: (compra ? `Compra en la página · ${/REELS/.test(compra) ? 'AiUDA · ' : ''}${compra}` : `Sistemas IA · ${ETIQUETA_PERFIL[perfil]}`).slice(0, 200),
      notas, stage: 'nuevo', temperature: califica ? 'caliente' : 'tibio', agent_id: adm?.[0]?.id ?? undefined,
      anuncio_id: t(utm.utm_content, 25) || undefined, pieza_codigo: extraerCodigo(utm.utm_content) ?? undefined, pieza_via: 'enlace',
      // Solo al crear: a un lead que ya existe no se le cambian las etiquetas (podría sacarlo de su seguimiento de 321).
      tags: ['aiuda', 'pagina-personal', ...(/REELS/.test(compra || '') ? ['reels'] : [])],
    })
    await createActivity({ lead_id: lead.id, type: 'nota', description: `${isNew ? 'Se registró' : 'Volvió a registrarse'} ${b.origen === 'reels-inmobiliarios' ? `en /reels-inmobiliarios para comprar ${compra}` : `en la página personal de Byron · ${califica ? 'califica' : 'no califica'}: ${motivo}`}`, metadata: { pagina: slug, perfil, respuestas, red, utm } }).catch(() => undefined)

    const { data: v, error } = await db.from('pagina_visitantes').insert({
      pagina_slug: slug, nombre, telefono, email, empresa_nombre: empresa || null, ruc: ruc || null, ruc_verificado: rucVerificado,
      ruc_razon_social: datosSri?.razon_social || null, perfil, respuestas, quiere_solucionar: solucionar || null,
      califica, motivo, lead_id: lead.id, idioma, utm,
    }).select('id').single()
    if (error || !v) throw error || new Error('sin visitante')

    await sumarEvento(slug, red, 'registro')
    if (califica) await sumarEvento(slug, red, 'calificado')

    // Código por WhatsApp solo si la plantilla está aprobada y configurada.
    let verificar = false
    if (plantillaCodigo() && !compra) {
      const codigo = nuevoCodigo()
      await db.from('pagina_visitantes').update({ codigo_hash: hashCodigo(codigo, v.id), codigo_expira: new Date(Date.now() + VIGENCIA_MIN * 60_000).toISOString() }).eq('id', v.id)
      verificar = (await enviarCodigo(telefono, codigo, idioma)).ok
    }

    const ip = ipDe(request), ua = request.headers.get('user-agent'), eventId = t(b.event_id, 80) || `pag-${v.id}`
    after(async () => {
      const deReels = esReels(compra || '')
      const comun = { url: deReels ? `${landingsUrl()}/reels-inmobiliarios` : `${landingsUrl()}/${slug}`, email, telefono, nombre, fbp: t(b.fbp, 120) || null, fbc: t(b.fbc, 200) || null, ip, ua, contenido: 'Página personal', contenidoId: slug, pixelId: (deReels && pixelReels()) || pixelDePagina(pagina.ajustes), categoria: 'pagina_personal' }
      const envio = await enviarEventoMeta({ evento: 'Lead', eventId, ...comun })
      if (!envio.ok) console.error('[meta] Lead', envio.error)
      if (califica) await enviarEventoMeta({ evento: 'LeadCalificado', eventId: `${eventId}-c`, ...comun }).catch(() => undefined)
      // Aviso interno a dirección: campana siempre; WhatsApp a Byron solo si califica.
      // La compra directa avisa al pagar, no al dejar los datos.
      if (!compra) await notificar({ nivel: califica ? 'importante' : 'info', departamento: 'ventas', titulo: `${califica ? 'Registro calificado' : 'Registro'} en tu página: ${nombre}`, detalle: `${ETIQUETA_PERFIL[perfil]} · ${motivo}${solucionar ? `\nQuiere: ${solucionar}` : ''}`, enlace: `/leads/${lead.id}` }).catch(() => undefined)
    })
    // El pase abre las herramientas de prueba y las compras (se guarda en el navegador del visitante).
    return NextResponse.json({ ok: true, califica, verificar, visitante: verificar ? v.id : undefined, wa, pase: crearPase(v.id) })
  } catch (e) {
    console.error('[pagina] registro', e)
    return NextResponse.json({ error: idioma === 'es' ? 'No pudimos registrarte. Escríbenos por WhatsApp.' : 'We could not sign you up. Message us on WhatsApp.', wa }, { status: 500 })
  }
}
