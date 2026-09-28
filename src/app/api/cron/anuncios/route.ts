// Cada día: sincroniza los anuncios de Meta y guarda la foto diaria de Meta (seguidores, pauta, alcance).
import { NextRequest, NextResponse } from 'next/server'
import { sincronizarAnuncios } from '@/lib/anuncios'
import { guardarFotoMeta } from '@/lib/meta-diario'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!bearer || bearer !== process.env.CRON_SECRET) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const [anuncios, foto] = await Promise.allSettled([sincronizarAnuncios(), guardarFotoMeta()])
  const r = (x: PromiseSettledResult<unknown>) => (x.status === 'fulfilled' ? x.value : { error: String(x.reason?.message || x.reason) })
  return NextResponse.json({ anuncios: r(anuncios), foto_meta: r(foto) })
}
