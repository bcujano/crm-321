// Contacto y cotización desde cotiza.321archlab.com (sitio aparte, repositorio cotizador-321). El navegador del visitante llama
// directo aquí (CORS solo para ese dominio), así el límite por IP es el de la persona y el cotizador no toca la base.
//  · paso «datos»: crea o actualiza el lead por teléfono (lib/leads-service: clasificación y marca de prueba incluidas) con su fuente (UTM).
//  · paso «cotizacion»: guarda la cotización en `cotizaciones_online`, deja en Notas el resumen «Campo: valor» y en Actividad lo cotizado (regla G).
// Los montos llegan del cotizador, que los calcula con la lista única de precios (docs/47 §3); aquí no se inventa ninguno (regla C).
//  · GET: la cargotectura tal como la cobra /cargotectura (Byron, 2026-11-03: «no quiero errores»): precio de cada módulo por ciudad y
//    acabado (Alto y Lujo) con el flete ya sumado (precioModulo), con los precios vivos del Catálogo 321. Así cotiza.321 no repite la fórmula.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { createActivity, upsertLeadByPhone } from '@/lib/leads-service'
import { limitar } from '@/lib/limite-peticiones'
import { EMPRESA_321 } from '@/lib/empresa-solicitud'
import { avisarError, resumirError } from '@/lib/errores'
import { preciosCargotectura } from '@/lib/precios/servidor'
import { ACABADOS, CIUDADES, OTRA, PRODUCTOS, aplicarPrecios, fleteContenedor, precioModulo, zonaModelo } from '@/lib/calculadora-proyecto'
import { POR_QUE_CHICOS, techoPromesa } from '@/lib/cargotectura-promesa'
import linea from '@/data/cargotectura-productos.json'

const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const n = (v: unknown) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.round(x * 100) / 100 : null }
const usd = (x: number) => '$' + x.toLocaleString('es-EC', { maximumFractionDigits: 2 })

const ORIGENES = () => (process.env.COTIZA_ORIGENES || 'https://cotiza.321archlab.com').split(',').map((o) => o.trim().replace(/\/+$/, ''))
function cabeceras(request: NextRequest): Record<string, string> {
  const o = request.headers.get('origin') || ''
  const permitido = ORIGENES().includes(o) || (process.env.NODE_ENV !== 'production' && /^http:\/\/localhost:\d+$/.test(o))
  return permitido ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : { Vary: 'Origin' }
}
const responder = (request: NextRequest, cuerpo: unknown, status = 200) => NextResponse.json(cuerpo, { status, headers: cabeceras(request) })

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'cotiza-get', 60, 60_000)
  if (limite) return limite
  aplicarPrecios(await preciosCargotectura())
  const ciudades = [...CIUDADES, OTRA].map((c) => ({
    id: c.id, nombre: c.label, zona: c.zona || 'Otra', region: zonaModelo(c), flete_contenedor: fleteContenedor(c),
    // Precio de cada módulo puesto en la obra, sin IVA, con el flete de sus contenedores (el mismo número de las tarjetas de /cargotectura).
    modulos: Object.fromEntries(ACABADOS.map((a) => [a.id, Object.fromEntries(PRODUCTOS.map((p) => [p.id, precioModulo(p, a.id, c)]))])),
  }))
  return NextResponse.json({
    actualizado: new Date().toISOString(), iva: linea.iva, titular: `Lujo a menos de $${techoPromesa()} por m²`, por_que_chicos: POR_QUE_CHICOS,
    acabados: ACABADOS.map((a) => ({ id: a.id, nombre: a.nombre })),
    productos: PRODUCTOS.map((p) => ({ id: p.id, nombre: p.nombre, detalle: p.detalle, m2: p.m2, contenedores: p.contenedores, usos: p.usos })),
    ciudades,
  }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } })
}

export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: cabeceras(request) })
}

// Servicio del cotizador → tipo de servicio del CRM (los mismos valores que usa el resto del sistema).
const TIPO: Record<string, string> = {
  construccion: 'construccion_convencional', cargotectura: 'cargotectura', diseno: 'diseno_arquitectonico',
  remodelacion: 'remodelacion', administracion: 'administracion_inmueble', corretaje: 'corretaje_venta',
}

export async function POST(request: NextRequest) {
  const limite = limitar(request, 'cotiza', 12, 10 * 60_000)
  if (limite) return responder(request, { error: 'Demasiadas solicitudes. Intenta en unos minutos.' }, 429)
  const b = await request.json().catch(() => ({}))
  if (b.sitio) return responder(request, { ok: true }) // trampa para bots (campo oculto)

  const nombre = t(b.nombre, 120), telefono = t(b.telefono, 20).replace(/[^\d+]/g, '')
  if (!nombre || telefono.replace(/\D/g, '').length < 7) return responder(request, { error: 'Escribe tu nombre y un WhatsApp válido.' }, 400)
  if (!b.consentimiento) return responder(request, { error: 'Necesitamos tu autorización para contactarte.' }, 400)

  const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, string>
  const fuenteUtm = t(utm.utm_source, 40).toLowerCase()
  const source = /instagram|\big\b/.test(fuenteUtm) ? 'instagram' : /facebook|\bfb\b|meta/.test(fuenteUtm) ? 'facebook' : 'sitio_web'
  const c = (b.cotizacion && typeof b.cotizacion === 'object' ? b.cotizacion : null) as Record<string, unknown> | null
  const servicio = t(c?.servicio, 30)
  const desde = n(c?.desde), hasta = n(c?.hasta), total = n(c?.total)
  // «desde» es el precio de la lista; «total» ya trae el IVA cuando la lista dice «+ IVA».
  const precioTxt = !desde ? 'por confirmar' : `${usd(desde)}${hasta ? ` a ${usd(hasta)}` : ''}${c?.mas_iva ? ` + IVA${total ? ` (total ${usd(total)})` : ''}` : ''}`
  const notas = [
    ['Origen', `Cotizador en línea (cotiza.321archlab.com)${b.paso === 'cotizacion' ? '' : ' · datos'}`],
    ['Ciudad', t(b.ciudad, 80)], ['Servicio', t(c?.servicio_nombre, 80)], ['Acabado', t(c?.acabado, 20)], ['Opción', t(c?.opcion, 300)], ['Región', t(c?.region, 30)],
    ['Cantidad', t(c?.base_texto, 80)], ['Precio cotizado', c ? precioTxt : ''],
    ['Campaña', t(utm.utm_campaign, 80)], ['Llegó desde', t(utm.utm_source, 40)],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')

  try {
    const db = getServiceClient()
    const { data: adm } = await db.from('agents').select('id').eq('active', true).in('role', ['superadmin', 'admin']).order('created_at', { ascending: true }).limit(1)
    const { lead, isNew } = await upsertLeadByPhone({
      nombre, telefono, email: t(b.email, 120).toLowerCase() || null, empresa_id: EMPRESA_321, source,
      ...(TIPO[servicio] ? { service_type: TIPO[servicio] } : {}),
      servicio_detalle: (c ? `Cotizador · ${t(c.servicio_nombre, 60)}${c.opcion ? ` · ${t(c.opcion, 120)}` : ''}` : 'Cotizador en línea').slice(0, 200),
      ubicacion_proyecto: t(b.ciudad, 80) || undefined,
      presupuesto_estimado: total || desde, presupuesto_origen: total || desde ? 'simulador' : null,
      notas, stage: c ? 'cotizado' : 'nuevo', temperature: c ? 'caliente' : 'tibio',
      agent_id: adm?.[0]?.id ?? undefined, anuncio_id: t(utm.utm_content || utm.ad_id, 25) || undefined,
    })

    let cotizacionId: string | null = null
    if (c && servicio) {
      const items = Array.isArray(c.items) ? (c.items as Record<string, unknown>[]).slice(0, 20).map((i) => ({
        categoria: t(i.categoria, 40), descripcion: t(i.descripcion, 300), unidad: t(i.unidad, 20),
        cantidad: Number(i.cantidad) || 0, precio_unitario: Number(i.precio_unitario) || 0, subtotal: Number(i.subtotal) || 0,
      })) : []
      const { data, error } = await db.from('cotizaciones_online').insert({
        lead_id: lead.id, empresa_id: EMPRESA_321, servicio: servicio.slice(0, 30), variante: t(c.opcion, 300) || null, modo: 'rapido',
        parametros: { codigo: t(c.codigo, 120), acabado: t(c.acabado, 20), region: t(c.region, 30), base: n(c.base), base_texto: t(c.base_texto, 80), desde, hasta, mas_iva: !!c.mas_iva, precios_actualizados: t(c.precios_actualizados, 40), utm },
        items, subtotal: n(c.subtotal) || 0, iva: n(c.iva) || 0, total: total || 0,
      }).select('id').single()
      if (error) throw error
      cotizacionId = data.id as string
      await db.from('leads').update({ cotizacion_numero: cotizacionId.slice(0, 8).toUpperCase(), cotizacion_monto: total || desde, cotizacion_fecha: new Date().toISOString() }).eq('id', lead.id)
    }
    await createActivity({
      lead_id: lead.id, type: 'nota',
      description: c
        ? `Cotizó en línea: ${t(c.servicio_nombre, 60)}${c.opcion ? ` · ${t(c.opcion, 120)}` : ''} — ${precioTxt}.`
        : `${isNew ? 'Nuevo contacto' : 'Volvió'} desde el cotizador en línea${t(utm.utm_source, 40) ? ` (llegó desde ${t(utm.utm_source, 40)})` : ''}.`,
      metadata: { pagina: 'cotiza', paso: c ? 'cotizacion' : 'datos', utm, cotizacion_id: cotizacionId },
    }).catch(() => undefined)
    return responder(request, { ok: true, cotizacion_id: cotizacionId, numero: cotizacionId?.slice(0, 8).toUpperCase() || null })
  } catch (e) {
    await avisarError(resumirError(e, '/api/publico/cotiza', 'POST')).catch(() => undefined)
    return responder(request, { error: 'No pudimos registrar tus datos. Escríbenos por WhatsApp.' }, 500)
  }
}
