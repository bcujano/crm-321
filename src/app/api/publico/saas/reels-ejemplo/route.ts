// Reels de ejemplo para la landing: los que la fábrica de 321 ya fabricó Y publicó (ya son públicos en redes). Distintos entre sí: primero uno por estilo.
// Sin sesión. Solo lee reels publicados de la empresa de la plataforma; nunca borradores ni de otras empresas.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { limitar } from '@/lib/limite-peticiones'
import { EMPRESA_PLATAFORMA_ID } from '@/lib/ia-llaves'

export const revalidate = 600
const CUANTOS = 25

export async function GET(request: NextRequest) {
  const limite = limitar(request, 'saas-reels', 60)
  if (limite) return limite
  try {
    const { data } = await getServiceClient().from('publicaciones_programadas')
      .select('id,caption,media_urls,estilo:parametros->>estilo,created_at')
      .eq('empresa_id', EMPRESA_PLATAFORMA_ID).eq('tipo', 'reel').eq('estado', 'publicado')
      .order('created_at', { ascending: false }).limit(400)
    const vistos = new Set<string>(), usados = new Set<string>(), primeros: Reel[] = [], resto: Reel[] = []
    for (const f of (data || []) as { id: string; caption: string | null; media_urls: string[] | null; estilo: string | null }[]) {
      const url = (f.media_urls || []).find((u) => /^https:\/\/.+\.(mp4|mov|webm)(\?|$)/i.test(u))
      if (!url || usados.has(url)) continue
      usados.add(url)
      const titulo = String(f.caption || '').split('\n')[0].replace(/#\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 90)
      const reel = { id: f.id, url, titulo, estilo: f.estilo || '' }
      if (f.estilo && !vistos.has(f.estilo)) { vistos.add(f.estilo); primeros.push(reel) } else resto.push(reel)
    }
    const reels = [...primeros, ...resto].slice(0, CUANTOS)
    return NextResponse.json({ reels }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } })
  } catch {
    return NextResponse.json({ reels: [] })
  }
}
interface Reel { id: string; url: string; titulo: string; estilo: string }
