// Métricas guardadas de cada pieza (SQL 108, las llena /api/cron/metricas cada 6 h). Lectura con sesión: marcas con su cuenta de Instagram y
// las piezas de la marca elegida. «medir=1» (superadmin) mide en el momento, sin esperar al cron.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { medirYGuardar } from '@/lib/marketing/metricas-piezas'

export const maxDuration = 300

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'Inicia sesión' }, { status: 401 })
  const db = await clienteDe(auth)
  const sp = request.nextUrl.searchParams
  if (sp.get('medir') === '1') {
    if (auth.agent.role !== 'superadmin') return NextResponse.json({ error: 'Solo dirección puede medir en el momento' }, { status: 403 })
    await medirYGuardar(db)
  }
  const { data: ms } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('tipo', 'marca')
  const marcas = ((ms || []) as { nombre: string; contenido?: { redes?: { ig_id?: string }; cuenta?: string } }[])
    .filter((m) => m.contenido?.redes?.ig_id).map((m) => ({ nombre: m.nombre, ig: m.contenido!.redes!.ig_id!, cuenta: m.contenido?.cuenta || '' }))
  const ig = sp.get('cuenta') || marcas[0]?.ig
  if (!ig) return NextResponse.json({ marcas, piezas: [] })
  const desde = new Date(Date.now() - Math.min(Number(sp.get('dias')) || 45, 180) * 86400e3).toISOString()
  const { data, error } = await db.from('metricas_piezas').select('media_id,tipo,pieza_id,publicado_at,enlace,texto,alcance,vistas,me_gusta,comentarios,guardados,compartidos,interacciones,seg_promedio,salto_pct,respuestas,toques_adelante,toques_atras,salidas,siguiente,visitas_perfil,seguidores_nuevos,datos,medido_at')
    .eq('cuenta_ig', ig).gte('publicado_at', desde).order('publicado_at', { ascending: false }).limit(500)
  if (error) return NextResponse.json({ marcas, piezas: [], falta_sql: /metricas_piezas/.test(error.message) || error.code === '42P01', error: error.message })
  return NextResponse.json({ marcas, cuenta: ig, piezas: data || [] })
}
