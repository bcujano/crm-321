import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

// AdsBoom con IA: planes de anuncios con aprobación previa (nada gasta créditos sin la aprobación de Byron).
const FUENTES = ['properties', 'admin_airbnb', 'catalogo_321']
const OBJETIVOS = ['mensajes_whatsapp', 'mensajes_instagram', 'formulario', 'trafico']
const EDITABLES = ['borrador', 'listo']

async function llamarMotor(ruta: string) {
  const url = process.env.POSTPRO_SERVICE_URL
  const secret = process.env.MOTOR_SECRET
  if (!url || !secret) throw new Error('Motor no configurado (POSTPRO_SERVICE_URL / MOTOR_SECRET)')
  const res = await fetch(`${url}/api/motor/${ruta}`, {
    method: 'POST', headers: { 'x-motor-secret': secret }, signal: AbortSignal.timeout(20000),
  })
  const datos = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(datos.detail || `Motor respondió ${res.status}`)
  return datos
}

// Recalcula el total de créditos y dólares con los anuncios que siguen incluidos.
function totales(plan: any) {
  const incluidos = (plan?.anuncios || []).filter((a: any) => a.incluido !== false)
  return {
    creditos_estimados: incluidos.reduce((t: number, a: any) => t + (Number(a.creditos) || 0), 0),
    costo_usd_estimado: incluidos.reduce((t: number, a: any) => t + (Number(a.costo_usd) || 0), 0),
  }
}

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  const db = await clienteDe(auth)
  if (id) {
    const { data, error } = await db.from('adsboom_planes').select('*').eq('id', id).single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ plan: data })
  }
  const { data, error } = await db.from('adsboom_planes')
    .select('id,fuente_tipo,fuente_id,fuente_nombre,objetivo,estado,creditos_estimados,costo_usd_estimado,creditos_usados,error_mensaje,meta_campaign_id,created_at,updated_at')
    .neq('estado', 'descartado').order('created_at', { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ planes: data })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const body = await request.json()
  const db = await clienteDe(auth)
  const ahora = new Date().toISOString()
  // Aprobar el plan o reintentar la generación gasta créditos; publicar crea pauta: solo administradores.
  if (['aprobar_plan', 'reintentar_generacion', 'marcar_publicando', 'marcar_publicado'].includes(body.action) && !auth.isAdmin) return NextResponse.json({ error: 'Solo un administrador puede hacer esto (gasta dinero o créditos)' }, { status: 403 })

  try {
    switch (body.action) {
      case 'crear_plan': {
        if (!FUENTES.includes(body.fuente_tipo) || !body.fuente_id) {
          return NextResponse.json({ error: 'Elige una propiedad, Airbnb o producto' }, { status: 400 })
        }
        const { data, error } = await db.from('adsboom_planes').insert({
          fuente_tipo: body.fuente_tipo, fuente_id: String(body.fuente_id), fuente_nombre: body.fuente_nombre || null,
          objetivo: OBJETIVOS.includes(body.objetivo) ? body.objetivo : 'mensajes_whatsapp',
          comentarios: body.comentarios || null, estado: 'generando_plan', created_by: auth.agent.id,
        }).select().single()
        if (error) throw error
        await llamarMotor(`adsboom/plan?plan_id=${data.id}`)
        return NextResponse.json({ plan: data })
      }

      case 'regenerar_plan': {
        const { data, error } = await db.from('adsboom_planes')
          .update({ estado: 'generando_plan', comentarios: body.comentarios || null, updated_at: ahora })
          .eq('id', body.id).in('estado', ['borrador', 'error']).select()
        if (error) throw error
        if (!data?.length) return NextResponse.json({ error: 'Solo se regenera un plan en borrador' }, { status: 409 })
        await llamarMotor(`adsboom/plan?plan_id=${body.id}`)
        return NextResponse.json({ ok: true })
      }

      case 'guardar_anuncios': {
        // Byron incluye/excluye anuncios o ajusta textos antes de aprobar (o después de ver la vista previa).
        const { data: fila, error } = await db.from('adsboom_planes').select('plan,estado').eq('id', body.id).single()
        if (error) throw error
        if (!EDITABLES.includes(fila.estado)) return NextResponse.json({ error: 'Este plan ya no se puede editar' }, { status: 409 })
        const cambios: Record<string, any> = Object.fromEntries((body.anuncios || []).map((a: any) => [a.id, a]))
        const plan = { ...fila.plan, anuncios: (fila.plan?.anuncios || []).map((a: any) => {
          const c = cambios[a.id]
          if (!c) return a
          return { ...a, incluido: c.incluido !== false, hook: c.hook ?? a.hook, texto_principal: c.texto_principal ?? a.texto_principal,
            titular: c.titular ?? a.titular, descripcion: c.descripcion ?? a.descripcion }
        }) }
        const r = await db.from('adsboom_planes').update({ plan, ...(fila.estado === 'borrador' ? totales(plan) : {}), updated_at: ahora }).eq('id', body.id)
        if (r.error) throw r.error
        return NextResponse.json({ ok: true })
      }

      case 'aprobar_plan': {
        // Aprobación = autorización de gasto: recién aquí el motor genera los creativos (uno por uno).
        const { data: fila, error } = await db.from('adsboom_planes').select('plan,estado').eq('id', body.id).single()
        if (error) throw error
        if (fila.estado !== 'borrador') return NextResponse.json({ error: 'El plan ya no está en borrador' }, { status: 409 })
        if (!(fila.plan?.anuncios || []).some((a: any) => a.incluido !== false)) {
          return NextResponse.json({ error: 'Incluye al menos un anuncio' }, { status: 400 })
        }
        const r = await db.from('adsboom_planes').update({
          estado: 'aprobado', aprobado_por: auth.agent.id, aprobado_at: ahora, ...totales(fila.plan), updated_at: ahora,
        }).eq('id', body.id).eq('estado', 'borrador')
        if (r.error) throw r.error
        await llamarMotor(`adsboom/generar?plan_id=${body.id}`)
        return NextResponse.json({ ok: true })
      }

      case 'reintentar_generacion': {
        // Si el motor se reinició a mitad de camino: retoma solo los anuncios que no tienen creativo.
        const r = await db.from('adsboom_planes').update({ estado: 'aprobado', updated_at: ahora })
          .eq('id', body.id).in('estado', ['generando', 'error']).not('aprobado_at', 'is', null).select()
        if (r.error) throw r.error
        if (!r.data?.length) return NextResponse.json({ error: 'No hay nada que reintentar' }, { status: 409 })
        await llamarMotor(`adsboom/generar?plan_id=${body.id}`)
        return NextResponse.json({ ok: true })
      }

      case 'marcar_publicando':
      case 'marcar_publicado': {
        const valores: Record<string, any> = { estado: body.action === 'marcar_publicado' ? 'publicado' : 'publicando', updated_at: ahora }
        if (body.meta_campaign_id) valores.meta_campaign_id = body.meta_campaign_id
        if (body.campana_id) valores.campana_id = body.campana_id
        if (body.error_mensaje !== undefined) valores.error_mensaje = body.error_mensaje
        const r = await db.from('adsboom_planes').update(valores).eq('id', body.id)
        if (r.error) throw r.error
        return NextResponse.json({ ok: true })
      }

      case 'fallo_publicacion': {
        const r = await db.from('adsboom_planes').update({ estado: 'listo', error_mensaje: `Meta: ${body.error_mensaje || 'error'}`, updated_at: ahora })
          .eq('id', body.id).eq('estado', 'publicando')
        if (r.error) throw r.error
        return NextResponse.json({ ok: true })
      }

      case 'descartar': {
        const r = await db.from('adsboom_planes').update({ estado: 'descartado', updated_at: ahora })
          .eq('id', body.id).in('estado', ['borrador', 'listo', 'error'])
        if (r.error) throw r.error
        return NextResponse.json({ ok: true })
      }

      default:
        return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Error en AdsBoom' }, { status: 500 })
  }
}
