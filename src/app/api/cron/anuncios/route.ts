// Sincroniza cada día los anuncios de Meta con el catálogo de anuncios del CRM.
import { NextRequest, NextResponse } from 'next/server'
import { sincronizarAnuncios } from '@/lib/anuncios'

export const maxDuration = 60

export async function GET(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!bearer || bearer !== process.env.CRON_SECRET) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  try {
    return NextResponse.json(await sincronizarAnuncios())
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'error' }, { status: 500 })
  }
}
