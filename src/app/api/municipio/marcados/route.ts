// Predios marcados del Municipio: guardar un predio, cambiar su estado, anotar, etiquetar, pasarlo a lead y ver el nombre de un propietario persona natural
// con finalidad registrada. Todo con la sesión del agente; el servidor nunca manda a la pantalla nombres de personas naturales sin ese registro.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { propietarioDe } from '@/lib/municipio'
import { createLead } from '@/lib/leads-service'
import { ESTADOS_PREDIO, FINALIDADES_PREDIO } from '@/lib/municipio-marcados'
import { clienteDe } from '@/lib/cliente-empresa'

const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const clave = (v: unknown) => String(v ?? '').replace(/\D/g, '').slice(0, 14)

/** Solo valores simples y cortos del catastro (nunca el nombre de una persona natural). */
function datosSeguros(d: unknown): Record<string, unknown> {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const k of ['parroquia', 'administracion', 'direccion', 'area_terreno_m2', 'area_construccion_m2', 'avaluo_total', 'avaluo_terreno', 'valor_m2_aiva', 'valor_referencial_aiva', 'destino', 'tipo_propietario', 'aiva', 'frente_m', 'fondo_m', 'tipo']) {
    const v = o[k]; if (typeof v === 'number' || typeof v === 'string') out[k] = typeof v === 'string' ? v.slice(0, 120) : v
  }
  // El propietario solo entra si es una persona jurídica (empresa), nunca una persona natural.
  if (o.ruc && typeof o.propietario === 'string' && !/NATURAL/i.test(String(o.tipo_propietario || ''))) { out.propietario = String(o.propietario).slice(0, 160); out.ruc = String(o.ruc).slice(0, 13) }
  return out
}

export async function GET(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await (await clienteDe(a)).from('predios_marcados').select('*').order('updated_at', { ascending: false }).limit(2000)
  if (SIN_TABLA(error)) return NextResponse.json({ sin_tabla: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ marcados: data || [] })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const db = (await clienteDe(a))
  const falla = (e: { code?: string; message?: string } | null) => (SIN_TABLA(e) ? NextResponse.json({ error: 'Falta aplicar la migración 051 en Supabase (sql/051_predios_marcados.sql).' }, { status: 400 }) : NextResponse.json({ error: e?.message || 'Error' }, { status: 400 }))

  switch (b.accion) {
    case 'marcar': {
      const c = clave(b.clave); if (c.length < 8) return NextResponse.json({ error: 'Clave catastral inválida.' }, { status: 400 })
      const { data: previo } = await db.from('predios_marcados').select('id').eq('clave_catastral', c).maybeSingle()
      if (previo) return NextResponse.json({ ok: true, id: previo.id, ya: true })
      const { data, error } = await db.from('predios_marcados').insert({ clave_catastral: c, origen: b.origen === 'reciclaje' ? 'reciclaje' : 'catastro', datos: datosSeguros(b.datos), estado: 'interesante', created_by: a.agent.id, responsable: a.agent.id }).select('*').single()
      return error ? falla(error) : NextResponse.json({ ok: true, id: data.id, marcado: data })
    }
    case 'estado': {
      if (!ESTADOS_PREDIO.some((e) => e.id === b.estado)) return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })
      const { error } = await db.from('predios_marcados').update({ estado: b.estado, updated_at: new Date().toISOString() }).eq('id', t(b.id, 40))
      return error ? falla(error) : NextResponse.json({ ok: true })
    }
    case 'nota': {
      const texto = t(b.texto, 1500); if (!texto) return NextResponse.json({ error: 'Escribe la nota.' }, { status: 400 })
      const { data: p } = await db.from('predios_marcados').select('notas').eq('id', t(b.id, 40)).maybeSingle()
      if (!p) return NextResponse.json({ error: 'Predio no encontrado.' }, { status: 404 })
      const notas = [{ fecha: new Date().toISOString(), autor: a.agent.nombre, texto }, ...((p.notas as unknown[]) || [])].slice(0, 100)
      const { error } = await db.from('predios_marcados').update({ notas, updated_at: new Date().toISOString() }).eq('id', t(b.id, 40))
      return error ? falla(error) : NextResponse.json({ ok: true, notas })
    }
    case 'etiquetas': {
      const et = (Array.isArray(b.etiquetas) ? b.etiquetas : []).map((x: unknown) => t(x, 30)).filter(Boolean).slice(0, 8)
      const { error } = await db.from('predios_marcados').update({ etiquetas: et, updated_at: new Date().toISOString() }).eq('id', t(b.id, 40))
      return error ? falla(error) : NextResponse.json({ ok: true })
    }
    case 'quitar': {
      const { error } = await db.from('predios_marcados').delete().eq('id', t(b.id, 40))
      return error ? falla(error) : NextResponse.json({ ok: true })
    }
    case 'revelar': {
      const c = clave(b.clave), fin = FINALIDADES_PREDIO.find((f) => f.id === b.finalidad)
      if (c.length < 8 || !fin) return NextResponse.json({ error: 'Elige para qué necesitas el dato.' }, { status: 400 })
      const prop = await propietarioDe(c)
      if (!prop) return NextResponse.json({ error: 'No se encontró el predio en el catastro.' }, { status: 404 })
      const { error } = await db.from('predios_accesos').insert({ clave_catastral: c, agente_id: a.agent.id, finalidad: fin.id, detalle: t(b.detalle, 300) || null })
      if (error) return falla(error)
      return NextResponse.json({ ok: true, ...prop, aviso: 'Dato de acceso público del catastro (LOPDP, Art. 7). Si lo contactas: di de dónde salió su dato, para qué lo usas y cómo darse de baja.' })
    }
    case 'a_lead': {
      const { data: p } = await db.from('predios_marcados').select('*').eq('id', t(b.id, 40)).maybeSingle()
      if (!p) return NextResponse.json({ error: 'Predio no encontrado.' }, { status: 404 })
      if (p.lead_id) return NextResponse.json({ error: 'Este predio ya pasó a lead.' }, { status: 400 })
      const nombre = t(b.nombre, 120), telefono = String(b.telefono || '').replace(/[^\d+]/g, '').slice(0, 20)
      if (!nombre || telefono.replace(/\D/g, '').length < 9) return NextResponse.json({ error: 'Para pasarlo a lead necesitas el nombre y el WhatsApp de la persona de contacto (los que obtuviste tú).' }, { status: 400 })
      const d = (p.datos || {}) as Record<string, unknown>
      const detalle = `Terreno ${p.clave_catastral}${d.parroquia ? ` · ${d.parroquia}` : ''}${d.area_terreno_m2 ? ` · ${Math.round(Number(d.area_terreno_m2)).toLocaleString('es-EC')} m²` : ''}`
      try {
        const lead = await createLead({ nombre, telefono, source: 'otro', stage: 'nuevo', temperature: 'tibio', service_type: 'compra', servicio_detalle: detalle, notas: `Origen: predio marcado en Municipio → Oportunidades (${p.origen}). ${((p.notas as { texto: string }[])?.[0]?.texto) || ''}`.slice(0, 600), agent_id: a.agent.id } as never, db)
        await db.from('predios_marcados').update({ estado: 'lead', lead_id: lead.id, updated_at: new Date().toISOString() }).eq('id', p.id)
        return NextResponse.json({ ok: true, lead_id: lead.id })
      } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'No se pudo crear el lead' }, { status: 400 }) }
    }
    default: return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  }
}
