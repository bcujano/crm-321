// Cada día: sincroniza los anuncios de Meta, guarda la foto diaria de Meta (seguidores, pauta, alcance) y manda a Meta
// las etapas pendientes de los leads que llegaron por anuncios a WhatsApp.
import { esCron } from '@/lib/auth-sistema'
import { NextRequest, NextResponse } from 'next/server'
import { sincronizarAnuncios } from '@/lib/anuncios'
import { guardarFotoMeta } from '@/lib/meta-diario'
import { sincronizarEventosWhatsapp } from '@/lib/meta-eventos-whatsapp'
import { leerPauta } from '@/lib/lectura-anuncios'
import { aplicarPausas } from '@/lib/pausa-por-tope'
import { guardarNumeroWhatsapp } from '@/lib/guardia-whatsapp'
import { guardarFoto } from '@/lib/copiloto'
import { activa, registrarEjecucion } from '@/lib/automatizaciones'
import { getServiceClient } from '@/lib/supabase'

export const maxDuration = 120

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!esCron(bearer)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  // Respaldo diario: etapas de los leads que llegaron por anuncios a WhatsApp que aún no recibió Meta.
  const [anuncios, foto, eventos] = await Promise.allSettled([sincronizarAnuncios(), guardarFotoMeta(), sincronizarEventosWhatsapp()])
  const r = (x: PromiseSettledResult<unknown>) => (x.status === 'fulfilled' ? x.value : { error: String(x.reason?.message || x.reason) })
  // Lectura diaria de la pauta (Byron 19-nov: antes la hacía una tarea de Claude). Va después del envío de etapas para contar lo de hoy.
  let lectura: unknown = { apagada: true }
  if (await activa('lectura_anuncios')) {
    try {
      const l = await leerPauta()
      const g = await guardarFoto(getServiceClient(), 'lectura_anuncios', l)
      lectura = { cuentas: l.cuentas.length, propuestas: l.propuestas.length, guardada: g }
      await registrarEjecucion('lectura_anuncios', `${l.cuentas.length} cuenta(s) leídas · ${l.propuestas.length} propuesta(s) · gasto de ayer $${l.gasto_ayer.toFixed(2)}`)
    } catch (e) { lectura = { error: (e as Error).message } }
  }
  // Pausa por regla (solo PAUSAR, nunca encender): campañas con fechas o tope en la configuración; sin configuración no hace nada.
  const pausas = await aplicarPausas().catch((e) => ({ error: (e as Error).message }))
  // Guardia: todo conjunto encendido hacia WhatsApp debe llevar el número del agente; si no, se pausa y se avisa.
  const guardia = await guardarNumeroWhatsapp().catch((e) => ({ error: (e as Error).message }))
  return NextResponse.json({ anuncios: r(anuncios), foto_meta: r(foto), eventos_whatsapp: r(eventos), lectura, pausas, guardia })
}
