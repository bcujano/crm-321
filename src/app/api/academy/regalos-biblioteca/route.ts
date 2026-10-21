// Biblioteca de regalos de los ebooks: un solo lugar con packs de prompts, agentes de IA, mini-apps HTML, descargas, enlaces y guías.
// Cada libro elige de aquí cuáles regala (se copia al libro y se puede ajustar ahí). La IA ayuda a crear prompts, agentes y mini-apps con el costo a la vista.
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { getServiceClient } from '@/lib/supabase'
import { sinAcceso, verifyAcademyAuth } from '@/lib/academy/auth'
import { estimarRegalo, generarPromptsRegalo, redactarAgenteRegalo } from '@/lib/ebook/estudio/ia'
import { blindarHtml, generarMiniApp } from '@/lib/ebook/miniapp'
import type { Brief, CapituloLibro, Esquema, LibroFila, TipoRegalo } from '@/lib/ebook/estudio/tipos'

export const maxDuration = 180
const TIPOS: TipoRegalo[] = ['prompts', 'agente', 'html', 'descarga', 'enlace', 'texto']
const SIN_TABLA = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''))
const t = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n)
const https = (v: unknown) => (/^https:\/\//.test(String(v || '')) ? t(v, 600) : undefined)

function contenidoLimpio(tipo: TipoRegalo, c: Record<string, any>) {
  if (tipo === 'prompts') return { prompts: (Array.isArray(c.prompts) ? c.prompts : []).slice(0, 30).map((p: any) => ({ titulo: t(p?.titulo, 80), prompt: t(p?.prompt, 1500) })).filter((p: any) => p.titulo && p.prompt) }
  if (tipo === 'agente') return { agente: { nombre: t(c.agente?.nombre, 60) || 'Asistente', instrucciones: t(c.agente?.instrucciones, 2500), saludo: t(c.agente?.saludo, 300), sugerencias: (Array.isArray(c.agente?.sugerencias) ? c.agente.sugerencias : []).slice(0, 4).map((z: unknown) => t(z, 100)).filter(Boolean) } }
  if (tipo === 'html') return { html_url: https(c.html_url) }
  if (tipo === 'descarga' || tipo === 'enlace') return { url: https(c.url) }
  return { texto: t(c.texto, 4000) }
}
const pseudoLibro = (tema: string, publico: string, contenido = '') => ({
  brief: { publico } as Brief, esquema: { titulo: tema, subtitulo: '' } as Esquema,
  capitulos: [{ titulo: tema, bajada: contenido || tema, bloques: [] }] as unknown as CapituloLibro[],
})

export async function GET(request: NextRequest) {
  const u = await verifyAcademyAuth(request); if (!u) return sinAcceso()
  const db = getServiceClient()
  const [{ data, error }, { data: libros }] = await Promise.all([
    db.from('regalos_biblioteca').select('*').eq('activo', true).order('updated_at', { ascending: false }),
    db.from('ebook_libros').select('id,titulo,extras'),
  ])
  // En qué libros se usa cada regalo de la biblioteca.
  const usos: Record<string, { id: string; titulo: string }[]> = {}
  for (const l of libros || []) for (const r of ((l.extras as LibroFila['extras'])?.pro?.regalos || [])) if (r.biblioteca_id) (usos[r.biblioteca_id] ||= []).push({ id: l.id, titulo: l.titulo })
  return NextResponse.json({ sin_tabla: SIN_TABLA(error), regalos: data || [], usos, costo_ia: estimarRegalo() })
}

export async function POST(request: NextRequest) {
  const u = await verifyAcademyAuth(request); if (!u) return sinAcceso()
  if (!u.esAdmin) return sinAcceso(403)
  const b = await request.json().catch(() => ({}))
  const db = getServiceClient()
  try {
    switch (b.accion) {
      case 'guardar': {
        const tipo = TIPOS.includes(b.tipo) ? (b.tipo as TipoRegalo) : null
        if (!tipo || !t(b.titulo, 100)) return NextResponse.json({ error: 'Falta el tipo o el título.' }, { status: 400 })
        const id = /^[0-9a-f-]{36}$/i.test(String(b.id || '')) ? String(b.id) : randomUUID()
        let contenido = contenidoLimpio(tipo, b.contenido || {}) as Record<string, unknown>
        if (tipo === 'html' && typeof b.html === 'string' && b.html.trim()) {
          if (b.html.length > 600_000) return NextResponse.json({ error: 'La mini-app pasa de 600 KB.' }, { status: 400 })
          const ruta = `regalos/html/${id}-${Date.now()}.html`
          const { error } = await db.storage.from('academy-medios').upload(ruta, Buffer.from(blindarHtml(b.html), 'utf-8'), { contentType: 'text/html; charset=utf-8', upsert: true })
          if (error) return NextResponse.json({ error: error.message }, { status: 400 })
          contenido = { html_url: db.storage.from('academy-medios').getPublicUrl(ruta).data.publicUrl }
        }
        if (tipo === 'html' && !contenido.html_url) return NextResponse.json({ error: 'Crea o sube la mini-app antes de guardar.' }, { status: 400 })
        const fila = { id, titulo: t(b.titulo, 100), tipo, descripcion: t(b.descripcion, 400), contenido, etiquetas: (Array.isArray(b.etiquetas) ? b.etiquetas : []).map((x: unknown) => t(x, 30)).filter(Boolean).slice(0, 8), origen: ['manual', 'ia', 'libro'].includes(b.origen) ? b.origen : 'manual', costo_usd: Number(b.costo_usd) || 0, updated_at: new Date().toISOString(), created_by: u.id }
        const { error } = await db.from('regalos_biblioteca').upsert(fila, { onConflict: 'id' })
        if (error) return NextResponse.json({ error: SIN_TABLA(error) ? 'Falta aplicar la migración 057 en Supabase (sql/057_regalos_biblioteca.sql).' : error.message }, { status: 400 })
        return NextResponse.json({ ok: true, id, contenido })
      }
      case 'borrar': {
        const { error } = await db.from('regalos_biblioteca').update({ activo: false }).eq('id', t(b.id, 40))
        return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true })
      }
      case 'ia_prompts': {
        const tema = t(b.tema, 300); if (tema.length < 8) return NextResponse.json({ error: 'Escribe el tema (una frase al menos).' }, { status: 400 })
        const p = pseudoLibro(tema, t(b.publico, 200), t(b.contexto, 3000))
        const r = await generarPromptsRegalo(p.brief, p.esquema, p.capitulos, null, Number(b.cantidad) || 10, { agentId: u.id })
        return NextResponse.json({ ok: true, ...r })
      }
      case 'ia_agente': {
        const tema = t(b.tema, 300); if (tema.length < 8) return NextResponse.json({ error: 'Escribe el tema (una frase al menos).' }, { status: 400 })
        const p = pseudoLibro(tema, t(b.publico, 200))
        const r = await redactarAgenteRegalo(p.brief, p.esquema, t(b.idea, 400), { agentId: u.id })
        return NextResponse.json({ ok: true, ...r })
      }
      case 'ia_miniapp': {
        const idea = t(b.idea, 800); if (idea.length < 10) return NextResponse.json({ error: 'Describe la mini-app (qué debe hacer).' }, { status: 400 })
        const r = await generarMiniApp({ idea, tema: t(b.tema, 300), publico: t(b.publico, 200), previo: typeof b.previo === 'string' ? b.previo : undefined, ajuste: t(b.ajuste, 600) || undefined, agentId: u.id })
        return NextResponse.json({ ok: true, ...r })
      }
      case 'desde_libro': {
        // Guarda en la biblioteca un regalo que ya existe en un libro (para reutilizarlo en otros).
        const { data: l } = await db.from('ebook_libros').select('extras').eq('id', t(b.libro_id, 40)).maybeSingle()
        const r = ((l?.extras as LibroFila['extras'])?.pro?.regalos || []).find((x) => x.id === t(b.regalo_id, 40))
        if (!r) return NextResponse.json({ error: 'Regalo no encontrado.' }, { status: 404 })
        const id = randomUUID()
        const { error } = await db.from('regalos_biblioteca').insert({ id, titulo: r.titulo, tipo: r.tipo, descripcion: r.descripcion, contenido: contenidoLimpio(r.tipo, r as unknown as Record<string, unknown>), origen: 'libro', created_by: u.id })
        if (error) return NextResponse.json({ error: SIN_TABLA(error) ? 'Falta aplicar la migración 057 en Supabase (sql/057_regalos_biblioteca.sql).' : error.message }, { status: 400 })
        return NextResponse.json({ ok: true, id })
      }
      default: return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
    }
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 400 }) }
}
