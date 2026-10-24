// Estudio de reels: biblioteca (prompts, estilos, personajes, marca, archivos…), estado de la cadena de agentes y subida de archivos propios.
// Lo de la biblioteca nunca es obligatorio: el agente solo usa lo que se adjunta al pedir un reel. Solo administradores.
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'

export const maxDuration = 300
const BUCKET = 'ai-generated-ads'
const TIPOS = ['prompt', 'estilo', 'plantilla', 'elemento', 'sonido', 'personaje', 'marca', 'archivo']
const MIMES: Record<string, string> = {
  'image/png': 'imagen', 'image/jpeg': 'imagen', 'image/webp': 'imagen', 'image/heic': 'imagen', 'image/heif': 'imagen', 'image/svg+xml': 'imagen',
  'video/mp4': 'video', 'video/quicktime': 'video', 'video/webm': 'video', 'audio/mpeg': 'audio', 'audio/wav': 'audio', 'audio/x-wav': 'audio', 'font/ttf': 'fuente', 'font/otf': 'fuente', 'application/octet-stream': 'archivo',
}
const MAX_BYTES = 50 * 1024 * 1024
const nombreSeguro = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'archivo'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const [items, estado] = await Promise.all([
    db.from('estudio_biblioteca').select('*').order('favorito', { ascending: false }).order('created_at', { ascending: false }).limit(500),
    db.from('estudio_estado').select('*'),
  ])
  const local = (estado.data || []).find((x: { clave: string }) => x.clave === 'estudio_local') as { valor?: Record<string, unknown>; updated_at?: string } | undefined
  const vivo = !!local?.updated_at && Date.now() - new Date(local.updated_at).getTime() < 120000 && local?.valor?.estado !== 'apagado'
  return NextResponse.json({
    items: items.data || [],
    falta_sql: !!items.error && /estudio_biblioteca/.test(items.error.message),
    estado: {
      local: { vivo, desde: local?.updated_at || null, ...(local?.valor || {}) },
      // Solo se dice si cada llave existe en el servidor (nunca su valor)
      llaves: { anthropic: !!process.env.ANTHROPIC_API_KEY, openai: !!process.env.OPENAI_API_KEY, google: !!(process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY), github: !!process.env.GITHUB_ACTIONS_TOKEN },
    },
  })
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const b = await request.json().catch(() => ({}))
  const ahora = new Date().toISOString()

  switch (b.accion) {
    case 'guardar': {
      const tipo = TIPOS.includes(b.tipo) ? b.tipo : null
      if (!tipo) return NextResponse.json({ error: 'Tipo desconocido' }, { status: 400 })
      const nombre = String(b.nombre || '').trim().slice(0, 140)
      if (!nombre) return NextResponse.json({ error: 'Ponle un nombre' }, { status: 400 })
      const fila = {
        tipo, nombre, motor: ['hyperframes', 'remotion', 'ambos'].includes(b.motor) ? b.motor : 'ambos',
        descripcion: String(b.descripcion || '').slice(0, 2000) || null,
        contenido: typeof b.contenido === 'object' && b.contenido ? b.contenido : {},
        preview_url: typeof b.preview_url === 'string' && /^https:\/\//.test(b.preview_url) ? b.preview_url.slice(0, 600) : null,
        tags: (Array.isArray(b.tags) ? b.tags : []).map((x: unknown) => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 10),
        favorito: !!b.favorito, updated_at: ahora,
      }
      const q = b.id ? db.from('estudio_biblioteca').update(fila).eq('id', b.id).select().single() : db.from('estudio_biblioteca').insert({ ...fila, created_by: auth.agent.id }).select().single()
      const { data, error } = await q
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ item: data })
    }
    case 'favorito': {
      const { error } = await db.from('estudio_biblioteca').update({ favorito: !!b.favorito, updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    case 'borrar': {
      const { error } = await db.from('estudio_biblioteca').delete().eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    case 'firmar': {
      // Subida DIRECTA del navegador al almacenamiento (fotos, videos, logos, música, fuentes; HEIC incluido: el agente lo convierte)
      const mime = String(b.mime || 'application/octet-stream')
      if (!MIMES[mime]) return NextResponse.json({ error: 'Formato no permitido. Usa imagen (PNG, JPG, WEBP, HEIC, SVG), video (MP4, MOV, WEBM), audio (MP3, WAV) o fuente (TTF, OTF).' }, { status: 400 })
      if (Number(b.bytes) > MAX_BYTES) return NextResponse.json({ error: 'El archivo pesa más de 50 MB. Comprímelo antes de subirlo.' }, { status: 413 })
      const path = `estudio/archivos/${Date.now()}-${randomBytes(3).toString('hex')}-${nombreSeguro(String(b.nombre || 'archivo'))}`
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
      if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
      return NextResponse.json({ path, token: data.token, bucket: BUCKET, url_publica: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, clase: MIMES[mime] })
    }
    case 'personaje': {
      // Hoja de referencia del personaje (frente, perfil, expresiones) con gpt-image-2. Se usa SOLO si se adjunta a un reel: no limita a nadie.
      const clave = process.env.OPENAI_API_KEY
      if (!clave) return NextResponse.json({ error: 'Falta OPENAI_API_KEY en el servidor' }, { status: 500 })
      const descripcion = String(b.descripcion || '').trim().slice(0, 1500)
      const nombre = String(b.nombre || '').trim().slice(0, 80)
      if (!nombre || descripcion.length < 15) return NextResponse.json({ error: 'Pon el nombre y una descripción de al menos una línea (edad, rasgos, ropa, personalidad, estilo de dibujo).' }, { status: 400 })
      const prompt = `Character reference sheet for an animated series: ${nombre}. ${descripcion}. Show the SAME character: full-body front view, three-quarter view, side profile, and four facial expressions (happy, surprised, worried, determined), consistent design, neutral light background, clean studio lighting, no text, no watermark.`
      const r = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST', headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(280000),
        body: JSON.stringify({ model: 'gpt-image-2', prompt, size: '1536x1024', quality: 'medium', n: 1 }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.data?.[0]?.b64_json) return NextResponse.json({ error: j.error?.message || `OpenAI ${r.status}` }, { status: 502 })
      const path = `estudio/personajes/${Date.now()}-${nombreSeguro(nombre)}.png`
      const up = await db.storage.from(BUCKET).upload(path, Buffer.from(j.data[0].b64_json, 'base64'), { contentType: 'image/png', upsert: true })
      if (up.error) return NextResponse.json({ error: up.error.message }, { status: 500 })
      const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
      const { data, error } = await db.from('estudio_biblioteca').insert({ tipo: 'personaje', nombre, descripcion, contenido: { prompt }, preview_url: url, created_by: auth.agent.id }).select().single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ item: data })
    }
  }
  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
