// Cada día: sincroniza los anuncios de Meta, guarda la foto diaria de Meta (seguidores, pauta, alcance) y manda a Meta
// las etapas pendientes de los leads que llegaron por anuncios a WhatsApp.
import { NextRequest, NextResponse } from 'next/server'
import { sincronizarAnuncios } from '@/lib/anuncios'
import { guardarFotoMeta } from '@/lib/meta-diario'
import { sincronizarEventosWhatsapp } from '@/lib/meta-eventos-whatsapp'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!bearer || bearer !== process.env.CRON_SECRET) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  // Respaldo diario: etapas de los leads que llegaron por anuncios a WhatsApp que aún no recibió Meta.
  const [anuncios, foto, eventos] = await Promise.allSettled([sincronizarAnuncios(), guardarFotoMeta(), sincronizarEventosWhatsapp()])
  const r = (x: PromiseSettledResult<unknown>) => (x.status === 'fulfilled' ? x.value : { error: String(x.reason?.message || x.reason) })
  return NextResponse.json({ anuncios: r(anuncios), foto_meta: r(foto), eventos_whatsapp: r(eventos) })
}
