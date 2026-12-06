// Estudio de reels: biblioteca (prompts, estilos, personajes, marca, archivos…), estado de la cadena de agentes y subida de archivos propios.
// Lo de la biblioteca nunca es obligatorio: el agente solo usa lo que se adjunta al pedir un reel. Solo administradores.
import { estudioVivo } from '@/lib/marketing/estudio-vivo'
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { verifyAuth } from '@/lib/auth-helpers'
import { clienteDe } from '@/lib/cliente-empresa'
import { firmarSubidaR2, r2Configurado, subirR2 } from '@/lib/r2'
import { destinoDe, limpiarConfiguracion, limpiarDestino, marcasDeContenido, textoConfiguracion, type ConfiguracionEstilo } from '@/lib/marketing/destino-referencia'

export const maxDuration = 300
const BUCKET = 'ai-generated-ads'
const TIPOS = ['prompt', 'estilo', 'plantilla', 'elemento', 'sonido', 'personaje', 'marca', 'archivo']
const MIMES: Record<string, string> = {
  'image/png': 'imagen', 'image/jpeg': 'imagen', 'image/webp': 'imagen', 'image/heic': 'imagen', 'image/heif': 'imagen', 'image/svg+xml': 'imagen',
  'video/mp4': 'video', 'video/quicktime': 'video', 'video/webm': 'video', 'audio/mpeg': 'audio', 'audio/wav': 'audio', 'audio/x-wav': 'audio', 'font/ttf': 'fuente', 'font/otf': 'fuente', 'application/octet-stream': 'archivo',
}
const MAX_BYTES = 50 * 1024 * 1024
const MAX_BYTES_R2 = 2 * 1024 * 1024 * 1024
const LARGO_INDICACIONES = 16000   // la configuración profunda del estilo entra completa en el encargo de la PC (2026-11-19)
const nombreSeguro = (n: string) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'archivo'

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth?.isAdmin) return NextResponse.json({ error: 'Solo administradores' }, { status: 403 })
  const db = await clienteDe(auth)
  const [items, estado] = await Promise.all([
    db.from('estudio_biblioteca').select('*').not('tags', 'cs', '{material-propio}').order('favorito', { ascending: false }).order('created_at', { ascending: false }).limit(500),
    db.from('estudio_estado').select('*'),
  ])
  const local = (estado.data || []).find((x: { clave: string }) => x.clave === 'estudio_local') as { valor?: Record<string, unknown>; updated_at?: string } | undefined
  // La PC avisa cada minuto; la regla de «encendida» es una sola (lib/marketing/estudio-vivo.ts)
  const vivo = estudioVivo(local?.updated_at, local?.valor as { estado?: string } | undefined)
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
    case 'reiniciar': {
      // Reinicio del estudio local pedido desde aquí (2026-11-24): la PC lo atiende entre trabajos (nunca a mitad de un reel), trae la
      // última versión del motor y vuelve a arrancar sola en ~30 s (postpro-321 motor/estudio_local.py `_reinicio_pedido`).
      const { error } = await db.from('estudio_estado').upsert({ clave: 'estudio_reinicio', valor: { pedido_at: ahora, por: auth.agent.nombre }, updated_at: ahora }, { onConflict: 'clave' })
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ ok: true })
    }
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
    case 'analizar_referencia': {
      // Ficha de la referencia (Byron, 2026-11-17: «un análisis completo de la pieza… todas las opciones posibles para usar ese referente»):
      // la pide a tu PC (motor/ficha_referencia.py, Claude Code con el plan Max). Pedida desde la ficha = primera en la cola.
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('contenido').eq('id', b.id).eq('tipo', 'archivo').single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe' }, { status: 404 })
      const c = (f.contenido || {}) as { analisis?: { estado?: string } }
      if (c.analisis?.estado === 'analizando') return NextResponse.json({ ok: true, analisis: c.analisis })
      const analisis = { ...(c.analisis || {}), estado: 'por_analizar', prioridad: 1, pedido_at: ahora, error: undefined }
      const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...c, analisis }, updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true, analisis })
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
      // `temporal`: material de trabajo de una sola vez (el video largo de Clipping, la toma de Yapping). Va a R2 bajo «temporales/», sin ocupar el Storage,
      // y se borra solo: el estudio lo borra al terminar y una regla de R2 lo vence a los pocos días si nadie lo usó.
      const temporal = b.temporal === true && r2Configurado()
      const path = `${temporal ? 'temporales/subidas' : 'estudio/archivos'}/${Date.now()}-${randomBytes(3).toString('hex')}-${nombreSeguro(String(b.nombre || 'archivo'))}`
      if (Number(b.bytes) > MAX_BYTES || temporal) {
        // Más de 50 MB (un video largo, una toma del celular): directo a R2 con una dirección firmada, sin pasar por el servidor ni por el Storage gratis
        if (!r2Configurado()) return NextResponse.json({ error: 'El archivo pesa más de 50 MB. Comprímelo antes de subirlo.' }, { status: 413 })
        if (Number(b.bytes) > MAX_BYTES_R2) return NextResponse.json({ error: 'El archivo pesa más de 2 GB. Recórtalo o comprímelo antes de subirlo.' }, { status: 413 })
        const f = firmarSubidaR2(BUCKET, path)
        return NextResponse.json({ modo: 'r2', path, url_subida: f.url_subida, url_publica: f.url_publica, clase: MIMES[mime] })
      }
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
      if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
      return NextResponse.json({ path, token: data.token, bucket: BUCKET, url_publica: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, clase: MIMES[mime] })
    }
    case 'probar_r2': {
      // Diagnóstico de la subida directa a R2 (2026-12-05): desde el servidor, sin CORS de por medio, se prueba (1) que la firma sirve (un PUT de
      // 1 byte) y (2) qué contesta R2 a la pregunta previa del navegador (OPTIONS con el origen del CRM). Así se sabe si falla la firma o el CORS.
      if (!r2Configurado()) return NextResponse.json({ ok: false, causa: 'sin_r2', detalle: 'R2 no está configurado en el servidor del CRM' })
      // El origen es el de la página que sube (el dominio del CRM), no el del servidor: Vercel ve su dirección interna *.vercel.app
      const pedido = String(b.origen || '')
      const origen = /^https?:\/\/[^/\s]+$/.test(pedido) ? pedido : new URL(request.url).origin
      const f = firmarSubidaR2(BUCKET, 'estudio/pruebas/subida.txt', 300)
      const put = await fetch(f.url_subida, { method: 'PUT', body: 'x', headers: { 'Content-Type': 'text/plain' }, signal: AbortSignal.timeout(20000) }).catch((e) => e as Error)
      const pre = await fetch(f.url_subida, { method: 'OPTIONS', headers: { Origin: origen, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type' }, signal: AbortSignal.timeout(20000) }).catch((e) => e as Error)
      const h = (r: Response | Error, n: string) => (r instanceof Response ? r.headers.get(n) : null)
      return NextResponse.json({
        ok: put instanceof Response && put.ok && pre instanceof Response && h(pre, 'access-control-allow-origin') !== null,
        origen, bucket: process.env.R2_BUCKET || '',
        firma: put instanceof Response ? { status: put.status, cuerpo: put.ok ? '' : (await put.text()).slice(0, 200) } : { error: put.message },
        cors: pre instanceof Response ? { status: pre.status, permite_origen: h(pre, 'access-control-allow-origin'), permite_metodos: h(pre, 'access-control-allow-methods'), permite_cabeceras: h(pre, 'access-control-allow-headers') } : { error: pre.message },
      })
    }
    case 'referencia': {
      // Recrear desde una referencia (2026-10-27): enlace de Instagram → video en nuestro Storage + ficha en la Biblioteca (para volver a usarla)
      const { buscarReferencia } = await import('@/lib/referencia-reel')
      let ref
      try { ref = await buscarReferencia(String(b.enlace || '').trim(), b.cuenta ? String(b.cuenta) : undefined) }
      catch (e) {
        const m = (e as Error).message
        return NextResponse.json(m === 'FALTA_CUENTA' ? { error: 'No pude leer de qué cuenta es el reel: escribe la @cuenta', falta_cuenta: true } : { error: m }, { status: 400 })
      }
      const ya = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'archivo').contains('tags', ['referencia']).eq('contenido->>codigo', ref.codigo).maybeSingle()
      if (ya.data) return NextResponse.json({ item: ya.data })
      if (ref.imagenes?.length) {   // un carrusel (2026-10-28): sus láminas a nuestro Storage (el enlace de Meta caduca) y una ficha en la Biblioteca
        const urls: string[] = []
        for (const [k, u] of ref.imagenes.entries()) {
          const img = await fetch(u, { signal: AbortSignal.timeout(60000) })
          if (!img.ok) continue
          const path = `estudio/referencias/${ref.cuenta}-${ref.codigo}-${String(k + 1).padStart(2, '0')}.jpg`
          // A R2, no a Supabase (2026-11-23: el Storage gratis se llenó con referencias de Instagram)
          try { urls.push(await subirR2(BUCKET, path, Buffer.from(await img.arrayBuffer()), 'image/jpeg')) } catch { /* esa lámina se omite */ }
        }
        if (!urls.length) return NextResponse.json({ error: 'No se pudieron copiar las láminas del carrusel' }, { status: 502 })
        const gancho = (ref.texto || '').split('\n').map((l) => l.trim()).find(Boolean)?.slice(0, 80) || ref.codigo
        const { data, error } = await db.from('estudio_biblioteca').insert({
          tipo: 'archivo', motor: 'ambos', nombre: `Referencia @${ref.cuenta} · ${gancho}`, descripcion: `Carrusel de referencia (${urls.length} láminas) para recrear o sacar un estilo.`,
          preview_url: urls[0], tags: ['referencia', 'carrusel', ref.cuenta], created_by: auth.agent.id,
          contenido: { url: urls[0], urls, clase: 'carrusel', cuenta: ref.cuenta, codigo: ref.codigo, enlace: ref.enlace, texto: ref.texto, ...(ref.metricas_publicas ? { metricas_publicas: ref.metricas_publicas } : {}) },
        }).select('id,nombre,contenido').single()
        if (error) return NextResponse.json({ error: error.message }, { status: 400 })
        return NextResponse.json({ item: data })
      }
      const video = await fetch(ref.video_url, { signal: AbortSignal.timeout(120000) })
      if (!video.ok) return NextResponse.json({ error: `No se pudo bajar el video de Meta (${video.status})` }, { status: 502 })
      const datos = Buffer.from(await video.arrayBuffer())
      if (datos.length > MAX_BYTES) return NextResponse.json({ error: 'El video pesa más de 50 MB' }, { status: 413 })
      const path = `estudio/referencias/${ref.cuenta}-${ref.codigo}.mp4`
      let url: string
      try { url = await subirR2(BUCKET, path, datos, 'video/mp4') } catch (e) { return NextResponse.json({ error: `No se pudo guardar el video: ${(e as Error).message}` }, { status: 502 }) }
      const gancho = (ref.texto || '').split('\n').map((l) => l.trim()).find(Boolean)?.slice(0, 80) || ref.codigo
      const { data, error } = await db.from('estudio_biblioteca').insert({
        tipo: 'archivo', motor: 'ambos', nombre: `Referencia @${ref.cuenta} · ${gancho}`, descripcion: 'Reel de referencia para recrear en un estilo nuestro.',
        preview_url: ref.miniatura, tags: ['referencia', ref.cuenta], created_by: auth.agent.id,
        contenido: { url, clase: 'video', cuenta: ref.cuenta, codigo: ref.codigo, enlace: ref.enlace, texto: ref.texto, ...(ref.metricas_publicas ? { metricas_publicas: ref.metricas_publicas } : {}) },
      }).select('id,nombre,contenido').single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ item: data })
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
    case 'destino_referencia': {
      // A qué cuentas aporta una referencia y para qué tipo de contenido (Byron, 2026-11-19: «ponme algo en cada tarjeta de referente donde pueda
      // decidir a qué cuenta o cuentas aporta»). Con `todas_del_creador`, lo mismo para todas las referencias guardadas de esa cuenta de Instagram.
      const { data: fm } = await db.from('estudio_biblioteca').select('id,nombre,tipo,contenido').eq('tipo', 'marca')
      const validas = marcasDeContenido(fm || []).map((m) => m.id)
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('id,contenido').eq('id', b.id).eq('tipo', 'archivo').single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe esa referencia' }, { status: 404 })
      const destino = limpiarDestino(b, validas)
      const filas: { id: string; contenido: Record<string, unknown> }[] = [f as { id: string; contenido: Record<string, unknown> }]
      const creador = String((f.contenido as { cuenta?: string })?.cuenta || '').replace(/^@/, '')
      if (b.todas_del_creador && creador) {
        const { data: otras } = await db.from('estudio_biblioteca').select('id,contenido').eq('tipo', 'archivo').eq('contenido->>cuenta', creador).neq('id', f.id).limit(200)
        filas.push(...((otras || []) as { id: string; contenido: Record<string, unknown> }[]))
      }
      // Disco limitado (regla H): una escritura por referencia, con pausa
      for (const [i, x] of filas.entries()) {
        const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(x.contenido || {}), destino: destino.cuentas.length || destino.tipos.length ? destino : undefined }, updated_at: ahora }).eq('id', x.id)
        if (error) return NextResponse.json({ error: error.message }, { status: 400 })
        if (i < filas.length - 1) await new Promise((r) => setTimeout(r, 120))
      }
      return NextResponse.json({ ok: true, destino, cambiadas: filas.length })
    }
    case 'configurar_estilo': {
      // Configuración del estilo editable en su ficha (2026-11-19): se guarda, rehace el texto del encargo y fija sus cuentas. El kit ya hecho
      // cambia solo si Byron pulsa «Rehacer el estilo» (la PC vuelve a leer este texto).
      const { data: fm } = await db.from('estudio_biblioteca').select('id,nombre,tipo,contenido').eq('tipo', 'marca')
      const marcas = marcasDeContenido(fm || [])
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('nombre,contenido').eq('id', b.id).eq('tipo', 'estilo').single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe' }, { status: 404 })
      const c = f.contenido as { kit?: string; referencia_nombre?: string }
      const configuracion = limpiarConfiguracion(b.configuracion, marcas.map((m) => m.id))
      const kit = c.kit === 'carrusel' ? 'carrusel' : 'reel'
      const indicaciones = textoConfiguracion(configuracion, { kit, referencia: c.referencia_nombre, marcas }).slice(0, LARGO_INDICACIONES)
      const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(f.contenido as object), configuracion, indicaciones, cuentas: configuracion.cuentas?.length ? configuracion.cuentas : undefined }, updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true, configuracion, indicaciones })
    }
    case 'crear_estilo': {
      // Panel de configuración (Byron, 2026-11-19: «necesito explicar qué quiero de esa referencia, lo más profundo posible»): el texto entra
      // completo en el encargo (motor/estilos.py y carrusel.crear_estilo lo ponen bajo «Lo que pidió Byron para este estilo») y queda en la ficha.
      const configDeEstilo = async (kit: 'reel' | 'carrusel'): Promise<{ configuracion?: ConfiguracionEstilo; indicaciones?: string; cuentas?: string[]; referencia_id?: string; referencia_nombre?: string; referencia_cuenta?: string }> => {
        const refId = typeof b.referencia_id === 'string' ? b.referencia_id : ''
        const { data: ref } = refId ? await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('id', refId).eq('tipo', 'archivo').maybeSingle() : { data: null }
        const referencia: { referencia_id?: string; referencia_nombre?: string; referencia_cuenta?: string } = ref ? { referencia_id: ref.id as string, referencia_nombre: String(ref.nombre).slice(0, 200),
          ...((ref.contenido as { cuenta?: string })?.cuenta ? { referencia_cuenta: String((ref.contenido as { cuenta?: string }).cuenta).replace(/^@/, '') } : {}) } : {}
        if (!b.configuracion) return referencia
        const { data: fm } = await db.from('estudio_biblioteca').select('id,nombre,tipo,contenido').eq('tipo', 'marca')
        const marcas = marcasDeContenido(fm || [])
        const configuracion = limpiarConfiguracion(b.configuracion, marcas.map((m) => m.id))
        // Sin cuentas en el panel: las que Byron ya decidió para la referencia
        if (!configuracion.cuentas?.length && ref) configuracion.cuentas = destinoDe(ref.contenido)?.cuentas || []
        const indicaciones = textoConfiguracion(configuracion, { kit, referencia: referencia.referencia_nombre, marcas }).slice(0, LARGO_INDICACIONES)
        return { ...referencia, configuracion, indicaciones, ...(configuracion.cuentas?.length ? { cuentas: configuracion.cuentas } : {}) }
      }
      // Crear un estilo desde un reel de referencia (2026-10-26): la PC de Byron (Claude Code, plan Max) lo analiza, escribe el kit,
      // hace un reel de ejemplo de 321 con 0 segundos quietos y su portada, y lo deja «por aprobar».
      if (b.kit === 'carrusel') {   // estilo de carrusel (2026-10-28): desde las láminas de un carrusel de referencia; la PC hace el kit y un ejemplo
        const urls = (Array.isArray(b.referencia_urls) ? b.referencia_urls : []).map(String).filter((u: string) => /^https:\/\//.test(u)).slice(0, 20)
        if (urls.length < 2) return NextResponse.json({ error: 'Sube al menos 2 láminas del carrusel de referencia (o pega su enlace)' }, { status: 400 })
        const cfg = await configDeEstilo('carrusel')
        const { data, error } = await db.from('estudio_biblioteca').insert({
          tipo: 'estilo', motor: 'ambos', nombre: 'Estilo de carrusel nuevo (analizando la referencia…)', tags: ['estilo-carrusel'], created_by: auth.agent.id, preview_url: urls[0],
          contenido: { kit: 'carrusel', estado: 'por_crear', referencia_urls: urls, formato: b.formato === '1:1' ? '1:1' : '4:5', ...cfg,
            indicaciones: cfg.indicaciones || String(b.indicaciones || '').trim().slice(0, LARGO_INDICACIONES) || undefined, tema_ejemplo: String(b.tema_ejemplo || '').trim().slice(0, 600) || undefined },
        }).select().single()
        if (error) return NextResponse.json({ error: error.message }, { status: 400 })
        return NextResponse.json({ item: data })
      }
      const url = String(b.referencia_url || '')
      if (!/^https:\/\//.test(url)) return NextResponse.json({ error: 'Sube primero el reel de referencia' }, { status: 400 })
      const cfgReel = await configDeEstilo('reel')
      const { data, error } = await db.from('estudio_biblioteca').insert({
        tipo: 'estilo', motor: 'hyperframes', nombre: 'Estilo nuevo (analizando la referencia…)', tags: ['estilo-reel'], created_by: auth.agent.id,
        contenido: { kit: 'reel', estado: 'por_crear', referencia_url: url.slice(0, 800), ...cfgReel, indicaciones: cfgReel.indicaciones || String(b.indicaciones || '').trim().slice(0, LARGO_INDICACIONES) || undefined },
      }).select().single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ item: data })
    }
    case 'aprobar_estilo':
    case 'reintentar_estilo': {
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('contenido').eq('id', b.id).single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe' }, { status: 404 })
      const estado = b.accion === 'aprobar_estilo' ? 'aprobado' : 'por_crear'
      const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...(f.contenido as object), estado, error: undefined }, updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      // Versión «Mona Lisa» (2026-11-01): al aprobarla reemplaza al estilo viejo: este se retira y sus turnos y piezas en cola pasan a la nueva
      const c = f.contenido as { reemplaza_a?: string; id_estilo?: string }
      if (b.accion === 'aprobar_estilo' && c.reemplaza_a && c.id_estilo && c.reemplaza_a !== c.id_estilo) {
        const viejo = c.reemplaza_a, nuevo = c.id_estilo
        const { data: v } = await db.from('estudio_biblioteca').select('id,contenido').eq('tipo', 'estilo').eq('contenido->>id_estilo', viejo).maybeSingle()
        if (v) await db.from('estudio_biblioteca').update({ contenido: { ...(v.contenido as object), estado: 'retirado', estado_antes: (v.contenido as { estado?: string }).estado, unido_a: nuevo }, updated_at: ahora }).eq('id', v.id)
        const { data: marcas } = await db.from('estudio_biblioteca').select('id,contenido').eq('tipo', 'marca')
        for (const m of (marcas || []) as { id: string; contenido: { produccion?: { turnos?: { estilos: string[] }[] } } }[]) {
          const turnos = m.contenido.produccion?.turnos
          if (!turnos?.some((t) => t.estilos.includes(viejo))) continue
          const nuevos = turnos.map((t) => ({ ...t, estilos: [...new Set(t.estilos.map((e) => (e === viejo ? nuevo : e)))] }))
          await db.from('estudio_biblioteca').update({ contenido: { ...m.contenido, produccion: { ...m.contenido.produccion, turnos: nuevos } } }).eq('id', m.id)
        }
        const { data: cola } = await db.from('publicaciones_programadas').select('id,parametros').eq('estado', 'por_generar').eq('parametros->>estilo', viejo)
        for (const p of (cola || []) as { id: string; parametros: Record<string, unknown> }[]) {
          await db.from('publicaciones_programadas').update({ parametros: { ...p.parametros, estilo: nuevo } }).eq('id', p.id)
        }
        return NextResponse.json({ ok: true, reemplazo: { viejo, nuevo } })
      }
      return NextResponse.json({ ok: true })
    }
    case 'retirar_estilo':
    case 'reactivar_estilo': {
      // Retirar (2026-11-01): el estilo deja de ofrecerse y de entrar en la producción continua, sin borrar su kit ni su referencia.
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('contenido').eq('id', b.id).eq('tipo', 'estilo').single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe' }, { status: 404 })
      const c = f.contenido as { estado?: string; estado_antes?: string }
      const estado = b.accion === 'retirar_estilo' ? 'retirado' : (c.estado_antes && c.estado_antes !== 'retirado' ? c.estado_antes : 'aprobado')
      const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...c, estado, ...(b.accion === 'retirar_estilo' ? { estado_antes: c.estado } : {}) }, updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true, estado })
    }
    case 'ajustar_voz_estilo': {
      // Ajustes de Byron sobre la voz del estilo (2026-11-01): voz de narración, tono al pedirla y duración. El estudio los lee en cada reel
      // (motor/estilos.py: ajustes_de) por encima de lo que trae el kit; no hace falta rehacer el estilo.
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('contenido').eq('id', b.id).eq('tipo', 'estilo').single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe' }, { status: 404 })
      const c = f.contenido as { voz?: Record<string, unknown> }
      const VOCES = ['Kore', 'Leda', 'Aoede', 'Zephyr', 'Sulafat', 'Achernar', 'Callirrhoe', 'Vindemiatrix', 'Puck', 'Charon', 'Fenrir', 'Orus', 'Gacrux', 'Algenib', 'Umbriel', 'Enceladus']
      const dur = Math.round(Number(b.duracion_s))
      const ajustes = { ...(typeof (c.voz || {}).ajustes === 'object' ? (c.voz as { ajustes: object }).ajustes : {}),
        ...(VOCES.includes(String(b.voz)) ? { voz: String(b.voz) } : {}), ...(String(b.tono || '').trim() ? { tono: String(b.tono).trim().slice(0, 200) } : {}),
        ...(dur >= 15 && dur <= 150 ? { duracion_s: dur } : {}) }
      const { error } = await db.from('estudio_biblioteca').update({ contenido: { ...c, voz: { ...(c.voz || {}), ajustes } }, updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true, ajustes })
    }
    case 'voz_estilos': {
      // Cómo suenan de verdad los últimos reels de cada estilo (regla C: cuentas sobre lo hecho, con su origen): palabras por segundo, palabras por
      // frase y cuántos cierran con la fórmula de la marca. Se compara en pantalla con las medidas de la referencia.
      const { data } = await db.from('publicaciones_programadas').select('estilo:parametros->>estilo,generacion,created_at')
        .eq('tipo', 'reel').in('estado', ['por_aprobar', 'pendiente', 'publicando', 'publicado']).not('parametros->>estilo', 'is', null).order('created_at', { ascending: false }).limit(300)
      const FORMULAS = /(un asesor de (321|aiuda)|te ayuda a revisarlo|te mando el curso|te enviamos el enlace del curso)/i
      const por: Record<string, { n: number; pps: number[]; frase: number[]; formula: number }> = {}
      for (const x of (data || []) as { estilo: string; generacion: { estudio?: { guion?: string; segundos?: number } } | null }[]) {
        const g = x.generacion?.estudio?.guion, seg = Number(x.generacion?.estudio?.segundos)
        if (!g || !seg) continue
        const e = (por[x.estilo] ||= { n: 0, pps: [], frase: [], formula: 0 })
        if (e.n >= 10) continue
        const palabras = g.split(/\s+/).filter(Boolean), frases = g.split(/[.!?…]+/).filter((s) => s.trim()).length || 1
        e.n++; e.pps.push(palabras.length / seg); e.frase.push(palabras.length / frases)
        if (FORMULAS.test(palabras.slice(-16).join(' '))) e.formula++
      }
      const media = (a: number[]) => (a.length ? Math.round((a.reduce((s, v) => s + v, 0) / a.length) * 10) / 10 : null)
      return NextResponse.json({ estilos: Object.fromEntries(Object.entries(por).map(([k, v]) => [k, { n: v.n, pps: media(v.pps), frase_media: media(v.frase), con_formula: v.formula }])) })
    }
    case 'material': {
      // Banco de material propio (2026-11-09, doc 49): lo que la PC procesó de la carpeta «Material 321» y de las subidas por partes,
      // más el estado de la última corrida y la lista de qué grabar (estudio_estado «material_propio», la escribe postpro-321/motor/material.py).
      const [filas, est] = await Promise.all([
        db.from('estudio_biblioteca').select('id,nombre,descripcion,preview_url,tags,contenido,created_at').eq('tipo', 'archivo').contains('tags', ['material-propio']).order('created_at', { ascending: false }).limit(2000),
        db.from('estudio_estado').select('valor,updated_at').eq('clave', 'material_propio').maybeSingle(),
      ])
      if (filas.error) return NextResponse.json({ error: filas.error.message }, { status: 400 })
      const { firmarFilaMaterial } = await import('@/lib/material-firma')   // los archivos están en Drive: enlaces firmados (2026-11-11)
      return NextResponse.json({ items: (filas.data || []).map((f) => firmarFilaMaterial(f)), estado: est.data ? { ...(est.data.valor as object), updated_at: est.data.updated_at } : null })
    }
    case 'material_firmar': {
      // Subida por partes (videos grandes del iPhone): el plan gratis de Supabase corta cada archivo en 50 MB, así que el navegador parte el
      // video en trozos de 40 MB; la PC los junta, lo procesa como cualquier archivo de la carpeta y borra los trozos.
      const mime = String(b.mime || '')
      if (!/^(image|video)\//.test(mime) && !/\.(heic|heif|mov|mp4|m4v|jpe?g|png)$/i.test(String(b.nombre || ''))) return NextResponse.json({ error: 'Solo fotos y videos' }, { status: 400 })
      const partes = Math.max(1, Math.min(200, Math.ceil(Number(b.bytes) / (40 * 1024 * 1024))))
      const lote = `${Date.now()}-${randomBytes(3).toString('hex')}`
      const firmas = []
      for (let i = 0; i < partes; i++) {
        const path = `estudio/material/entrada/${lote}/parte-${String(i).padStart(3, '0')}`
        const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path)
        if (error || !data) return NextResponse.json({ error: error?.message || 'No se pudo preparar la subida' }, { status: 500 })
        firmas.push({ path, token: data.token })
      }
      return NextResponse.json({ bucket: BUCKET, partes: firmas, tam_parte: 40 * 1024 * 1024 })
    }
    case 'material_registrar': {
      const partes = (Array.isArray(b.partes) ? b.partes : []).map(String).filter((p: string) => p.startsWith('estudio/material/entrada/'))
      if (!partes.length) return NextResponse.json({ error: 'Faltan las partes' }, { status: 400 })
      const nombre = String(b.nombre || 'archivo').slice(0, 140)
      const { data, error } = await db.from('estudio_biblioteca').insert({
        tipo: 'archivo', motor: 'ambos', nombre: `${nombre} (en cola de tu PC)`, tags: ['material-propio'], created_by: auth.agent.id,
        contenido: { propio: true, estado: 'por_procesar', partes, nombre_original: nombre, bytes: Number(b.bytes) || null, mime: String(b.mime || '') },
      }).select('id').single()
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ id: data.id })
    }
    case 'material_ajustar': {
      // Lo que Byron corrige a mano: de quién es la obra, para qué marcas sirve, autorizar un archivo con caras de clientes o niños, descartar o recuperar.
      const { data: f, error: e1 } = await db.from('estudio_biblioteca').select('tags,contenido').eq('id', b.id).contains('tags', ['material-propio']).single()
      if (e1 || !f) return NextResponse.json({ error: e1?.message || 'No existe' }, { status: 404 })
      const c = { ...(f.contenido as Record<string, unknown>) }
      let tags = (f.tags || []) as string[]
      const cambios: Record<string, unknown> = {}
      if ('obra' in b) {
        const { obraDelRegistro } = await import('@/lib/marketing/referentes')
        if (b.obra === 'propia') { c.propia = true; c.obra = String(b.obra_nombre || 'Obra de 321').slice(0, 120); c.cuenta = null }
        else if (b.obra === null || b.obra === '') { c.propia = true; c.obra = null; c.cuenta = null }
        else {
          const reg = obraDelRegistro(String(b.obra))
          if (!reg) return NextResponse.json({ error: 'Esa obra no está en el registro de obras' }, { status: 400 })
          c.propia = reg.propia; c.obra = reg.obra; c.cuenta = reg.cuenta
        }
        tags = tags.filter((t) => t !== 'obra-propia').concat(c.propia && c.obra ? ['obra-propia'] : [])
        cambios.obra = c.obra
      }
      if (Array.isArray(b.marcas)) {
        const marcas = b.marcas.map(String).filter((m: string) => ['321', 'byron', 'aiuda'].includes(m))
        c.marcas = marcas
        tags = tags.filter((t) => !t.startsWith('marca-')).concat(marcas.map((m: string) => `marca-${m}`))
        cambios.marcas = marcas
      }
      if (typeof b.autorizar === 'boolean') {
        c.privacidad = { ...((c.privacidad as object) || {}), autorizado: b.autorizar, autorizado_por: b.autorizar ? auth.agent.id : null, autorizado_at: b.autorizar ? ahora : null }
        cambios.autorizado = b.autorizar
      }
      if (typeof b.descartar === 'boolean') {
        c.estado = b.descartar ? 'descartado' : 'listo'
        c.motivo_descarte = b.descartar ? String(b.motivo || 'Descartado por Byron').slice(0, 200) : null
        tags = tags.filter((t) => t !== 'descartado').concat(b.descartar ? ['descartado'] : [])
        cambios.descartar = b.descartar
      }
      c.ajustes = [...((c.ajustes as unknown[]) || []), { por: auth.agent.id, at: ahora, ...cambios }].slice(-20)
      const { error } = await db.from('estudio_biblioteca').update({ contenido: c, tags: [...new Set(tags)], updated_at: ahora }).eq('id', b.id)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ ok: true })
    }
    case 'fotos_drive': {
      // Trae las fotos de Byron desde su carpeta de Drive (compartida con la cuenta de servicio) a la Biblioteca, marcadas «foto-byron»
      // para las portadas. Solo las nuevas; como mucho 25 por vez (pulsar de nuevo trae las siguientes). Inserción en lote (regla H).
      const { idCarpeta, imagenesDeCarpeta, descargar } = await import('@/lib/google-drive')
      const guardada = await db.from('estudio_estado').select('valor').eq('clave', 'drive_fotos').maybeSingle()
      const carpeta = idCarpeta(String(b.carpeta || '')) || (guardada.data?.valor as { carpeta?: string } | null)?.carpeta
      if (!carpeta) return NextResponse.json({ error: 'Pega el enlace de la carpeta de Drive con tus fotos' }, { status: 400 })
      if (b.carpeta) await db.from('estudio_estado').upsert({ clave: 'drive_fotos', valor: { carpeta }, updated_at: ahora })
      let fotos
      try { fotos = await imagenesDeCarpeta(carpeta) } catch (e) {
        return NextResponse.json({ error: `Drive no dejó leer la carpeta: ${(e as Error).message}. Compártela (lector) con ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL}.` }, { status: 400 })
      }
      const ya = await db.from('estudio_biblioteca').select('contenido').eq('tipo', 'archivo').contains('tags', ['foto-byron']).limit(2000)
      const vistos = new Set((ya.data || []).map((x: { contenido: { drive_id?: string } }) => x.contenido?.drive_id))
      const nuevas = fotos.filter((f) => !vistos.has(f.id)).slice(0, 25)
      const filas = []
      for (const f of nuevas) {
        const ext = f.mime === 'image/png' ? 'png' : f.mime === 'image/webp' ? 'webp' : 'jpg'
        const path = `estudio/fotos/${nombreSeguro(f.carpeta || 'general')}/${f.id}.${ext}`
        const up = await db.storage.from(BUCKET).upload(path, await descargar(f.id), { contentType: f.mime, upsert: true })
        if (up.error) continue
        const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
        filas.push({ tipo: 'archivo', nombre: f.nombre.slice(0, 140), contenido: { url, clase: 'imagen', drive_id: f.id, carpeta: f.carpeta }, preview_url: url,
          tags: ['foto-byron', nombreSeguro(f.carpeta || 'general').toLowerCase().slice(0, 30)], created_by: auth.agent.id })
      }
      if (filas.length) {
        const { error } = await db.from('estudio_biblioteca').insert(filas)
        if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      }
      return NextResponse.json({ en_drive: fotos.length, nuevas: filas.length, faltan: Math.max(0, fotos.filter((f) => !vistos.has(f.id)).length - filas.length) })
    }
  }
  return NextResponse.json({ error: 'Acción desconocida' }, { status: 400 })
}
