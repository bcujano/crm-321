import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth, type AuthContext } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { esDeOtraEmpresa } from '@/lib/empresa-sesion'
import { getLeadById, updateLead, createActivity, autoActivateSequence, shouldActivateSequence } from '@/lib/leads-service'
import { limpiarCotizacion, pendientesDe, type Cotizacion } from '@/lib/cotizacion'

// Cotizaciones formales de un lead (SQL 072).
//  GET  → todas, la más reciente primero.
//  POST → guarda (crea o, con `id`, actualiza) un BORRADOR. No toca el lead: ver lib/cotizacion.ts.
//  POST { accion: 'enviar', id } → la marca enviada y recién ahí escribe número, monto y fecha en el lead y lo pasa a
//       «Cotizado» (eso activa su seguimiento). Lo dispara una persona con su sesión; nunca un proceso automático.

const ETAPAS_QUE_NO_RETROCEDEN = ['negociacion', 'cerrado_ganado', 'cerrado_perdido']

async function leadPermitido(auth: AuthContext, id: string) {
  const lead = await getLeadById(id, await clienteDe(auth))
  if (esDeOtraEmpresa(auth, lead) || (!auth.isAdmin && lead.agent_id !== auth.agent.id)) return null
  return lead
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  try {
    if (!(await leadPermitido(auth, id))) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    const db = await clienteDe(auth)
    const { data, error } = await db.from('cotizaciones').select('*').eq('lead_id', id).order('created_at', { ascending: false }).limit(20)
    if (error) {
      // Sin la migración 072 la tabla no existe: la pantalla sigue funcionando sin historial.
      if (/cotizaciones/.test(error.message || '')) return NextResponse.json({ success: true, cotizaciones: [], falta_migracion: true })
      throw error
    }
    return NextResponse.json({ success: true, cotizaciones: data || [] })
  } catch (e) {
    console.error('[cotizaciones] GET', e)
    return NextResponse.json({ error: 'No se pudieron leer las cotizaciones' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { id } = await params
  try {
    const lead = await leadPermitido(auth, id)
    if (!lead) return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
    const body = await request.json()
    const db = await clienteDe(auth)

    if (body?.accion === 'enviar') {
      if (!body.id) return NextResponse.json({ error: 'Falta la cotización' }, { status: 400 })
      const { data: cot, error } = await db.from('cotizaciones').select('*').eq('id', body.id).eq('lead_id', id).single()
      if (error || !cot) return NextResponse.json({ error: 'Cotización no encontrada' }, { status: 404 })
      const pendientes = pendientesDe(cot as Cotizacion)
      if (pendientes.length && !body.aun_con_pendientes) {
        return NextResponse.json({ error: `Quedan ${pendientes.length} puntos por confirmar`, pendientes }, { status: 409 })
      }
      const ahora = new Date().toISOString()
      const { data: enviada, error: e2 } = await db.from('cotizaciones')
        .update({ estado: 'enviada', enviada_at: ahora, updated_at: ahora }).eq('id', cot.id).select('*').single()
      if (e2) throw e2
      const cambios: Record<string, unknown> = {
        cotizacion_numero: cot.numero, cotizacion_monto: cot.monto_referencia, cotizacion_fecha: cot.fecha,
      }
      const pasaACotizado = lead.stage !== 'cotizado' && !ETAPAS_QUE_NO_RETROCEDEN.includes(lead.stage)
      if (pasaACotizado) cambios.stage = 'cotizado'
      const actualizado = await updateLead(id, cambios, await clienteDe(auth))
      if (pasaACotizado && shouldActivateSequence(lead.stage, 'cotizado')) await autoActivateSequence(id, 'cotizado')
      await createActivity({
        lead_id: id, type: 'cotizacion',
        description: `Cotización ${cot.numero} enviada por ${auth.agent.nombre}` + (cot.monto_referencia ? ` · $${Number(cot.monto_referencia).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : ''),
        metadata: { cotizacion_id: cot.id },
      }, await clienteDe(auth)).catch(() => undefined)
      return NextResponse.json({ success: true, cotizacion: enviada, lead: actualizado })
    }

    const fila = limpiarCotizacion(body, id)
    const ahora = new Date().toISOString()
    if (body?.id) {
      // Una cotización enviada no se reescribe: lo que el cliente recibió queda tal cual. Para cambiarla, se duplica.
      const { data: previa } = await db.from('cotizaciones').select('estado').eq('id', body.id).eq('lead_id', id).single()
      if (!previa) return NextResponse.json({ error: 'Cotización no encontrada' }, { status: 404 })
      if (previa.estado !== 'borrador') return NextResponse.json({ error: 'Esta cotización ya se envió: duplícala para cambiarla.' }, { status: 409 })
      const { data, error } = await db.from('cotizaciones').update({ ...fila, estado: 'borrador', updated_at: ahora }).eq('id', body.id).select('*').single()
      if (error) throw error
      return NextResponse.json({ success: true, cotizacion: data })
    }
    const { data, error } = await db.from('cotizaciones').insert({ ...fila, estado: 'borrador', creado_por: auth.agent.nombre }).select('*').single()
    if (error) throw error
    return NextResponse.json({ success: true, cotizacion: data })
  } catch (e) {
    console.error('[cotizaciones] POST', e)
    return NextResponse.json({ error: 'No se pudo guardar la cotización' }, { status: 500 })
  }
}
