// Cuentas de Instagram a las que se puede publicar: las que tienen vinculada las páginas de Facebook a las que accede el token de Meta del CRM.
// Se piden a Meta en vivo (no se guardan): si vinculas o desvinculas una cuenta en Meta, aquí cambia sola.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'

export const maxDuration = 30

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const token = process.env.META_PAGE_ACCESS_TOKEN
  if (!token) return NextResponse.json({ error: 'Falta el token de Meta en el servidor (META_PAGE_ACCESS_TOKEN)' }, { status: 500 })
  try {
    const r = await fetch(`https://graph.facebook.com/v22.0/me/accounts?fields=name,id,instagram_business_account{id,username,name,followers_count,profile_picture_url}&limit=50&access_token=${token}`, { signal: AbortSignal.timeout(20000) })
    const j = await r.json()
    if (j.error) return NextResponse.json({ error: `Meta: ${j.error.message}` }, { status: 502 })
    const cuentas = (j.data || []).filter((p: { instagram_business_account?: unknown }) => p.instagram_business_account).map((p: { id: string; name: string; instagram_business_account: { id: string; username?: string; name?: string; followers_count?: number; profile_picture_url?: string } }) => ({
      ig_id: p.instagram_business_account.id, usuario: p.instagram_business_account.username || '', nombre: p.instagram_business_account.name || p.name,
      seguidores: p.instagram_business_account.followers_count ?? null, foto: p.instagram_business_account.profile_picture_url || null,
      pagina_id: p.id, pagina_nombre: p.name, es_la_de_siempre: p.instagram_business_account.id === process.env.META_INSTAGRAM_USER_ID,
    })).sort((a: { seguidores: number | null }, b: { seguidores: number | null }) => (b.seguidores || 0) - (a.seguidores || 0))
    return NextResponse.json({ cuentas })
  } catch (e) {
    return NextResponse.json({ error: `No se pudo consultar a Meta: ${e instanceof Error ? e.message : e}` }, { status: 502 })
  }
}
