// Estudio de animación: generar con IA (código HTML+CSS), afinar con una instrucción, guardar, listar y borrar.
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { FORMATOS_ANIM, generarAnimacion, proveedorAnim, sanearHtml, type FormatoAnim, type MarcaAnim } from '@/lib/animacion/generar'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 160
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const color = (v: unknown, d: string) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : d)

export async function GET(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await (await clienteDe(a)).from('animaciones').select('id,created_at,nombre,formato,brief,html,marca,version,costo_usd').order('created_at', { ascending: false }).limit(200)
  return NextResponse.json({ proveedor: proveedorAnim(), formatos: FORMATOS_ANIM, sin_tabla: SIN_TABLA(error), animaciones: data || [] })
}

export async function POST(request: NextRequest) {
  const a = await verifyAuth(request)
  if (!a) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const b = await request.json().catch(() => ({}))
  const db = (await clienteDe(a))
  try {
    if (b.accion === 'generar') {
      const brief = t(b.brief, 1200)
      if (brief.length < 8) return NextResponse.json({ error: 'Cuéntame qué quieres animar (una frase al menos).' }, { status: 400 })
      const formato = (b.formato in FORMATOS_ANIM ? b.formato : 'cuadrado') as FormatoAnim
      const marca: MarcaAnim = { nombre: t(b.marca?.nombre, 60), fondo: color(b.marca?.fondo, '#0f172a'), texto: color(b.marca?.texto, '#ffffff'), acento: color(b.marca?.acento, '#e8501c'), tipografia: ['moderna', 'editorial', 'tecnologica'].includes(b.marca?.tipografia) ? b.marca.tipografia : 'moderna' }
      const r = await generarAnimacion({ brief, formato, marca, textos: t(b.textos, 800) || undefined, previo: b.previo ? sanearHtml(String(b.previo)).slice(0, 60000) : undefined, ajuste: t(b.ajuste, 600) || undefined, agentId: a.agent.id })
      return NextResponse.json({ ok: true, ...r })
    }
    if (b.accion === 'guardar') {
      const html = sanearHtml(String(b.html || '')).slice(0, 200000)
      if (!/<html/i.test(html)) return NextResponse.json({ error: 'Falta la animación.' }, { status: 400 })
      const fila = { nombre: t(b.nombre, 80) || 'Animación sin nombre', formato: b.formato in FORMATOS_ANIM ? b.formato : 'cuadrado', brief: t(b.brief, 1200), html, marca: b.marca || {}, modelo: t(b.modelo, 40), costo_usd: Number(b.costo_usd) || 0, created_by: a.agent.id }
      const { data, error } = await db.from('animaciones').insert(fila).select('id').single()
      if (error) return NextResponse.json({ error: SIN_TABLA(error) ? 'Falta aplicar la migración 053 en Supabase (sql/053_animaciones.sql).' : error.message }, { status: 400 })
      return NextResponse.json({ ok: true, id: data.id })
    }
    if (b.accion === 'borrar') {
      const { error } = await db.from('animaciones').delete().eq('id', t(b.id, 40))
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 400 }) }
}
