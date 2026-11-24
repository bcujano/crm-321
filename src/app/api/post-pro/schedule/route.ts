import { after, NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { tokenDePagina } from '@/lib/meta-pagina'
import { prepararReel } from '@/lib/reel'
import { publicarHistoriaFacebook } from '@/lib/historia-facebook'
import { registrarEvento } from '@/lib/marketing/eventos'
import { fichaPorCuenta, fichasDeMarca, puedeSalirPor } from '@/lib/marketing/marcas'
import { publicarTiktokZernio, vaATiktok } from '@/lib/zernio'
import { propagarACuentasExtra } from '@/lib/marketing/cuentas-extra'
import { siguientesPartes } from '@/lib/marketing/series-votacion'
import { motivoReferentes } from '@/lib/marketing/referentes'
import { motivoSerie } from '@/lib/marketing/series'
import { aprobarSolas } from '@/lib/marketing/produccion-continua'
import { errorDePrueba, evaluarPruebas, paramsPrueba, pruebaDe } from '@/lib/marketing/reels-prueba'
import { motivoPalabra } from '@/lib/marketing/palabra-matriz'
import { esDeFabrica } from '@/lib/marketing/fabrica'

// Convert Google Drive URL to direct download, upload to Supabase Storage
async function ensureDirectVideoUrl(url: string, db: any): Promise<{ url: string; tempPath?: string }> {
  const isDrive = /drive\.google\.com|lh3\.googleusercontent\.com/.test(url)
  if (!isDrive) return { url }

  let fileId = ''
  const m1 = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
  const m2 = url.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
  const m3 = url.match(/drive\.google\.com\/open\?id=([^&]+)/)
  if (m1) fileId = m1[1]
  else if (m2) fileId = m2[1]
  else if (m3) fileId = m3[1]
  if (!fileId) return { url }

  // Use direct usercontent URL to avoid redirect issues on serverless
  const downloadUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download`
  console.log(`[Schedule] Downloading video from: ${downloadUrl}`)

  let buffer: Buffer
  const response = await fetch(downloadUrl, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CRM321/1.0)' } })
  if (response.ok) {
    buffer = Buffer.from(await response.arrayBuffer())
  } else {
    // Fallback
    const fallback = await fetch(`https://drive.google.com/uc?export=download&id=${fileId}`, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (!fallback.ok) throw new Error(`Drive download failed: ${response.status}`)
    buffer = Buffer.from(await fallback.arrayBuffer())
  }

  console.log(`[Schedule] Downloaded ${buffer.length} bytes`)
  if (buffer.length < 5000) {
    const text = buffer.toString('utf8').substring(0, 200)
    if (text.includes('html') || text.includes('confirm')) {
      throw new Error('Google Drive requires confirmation. File must be publicly shared.')
    }
    throw new Error(`File too small (${buffer.length} bytes)`)
  }

  const storagePath = `temp/${Date.now()}-scheduled-video.mp4`
  const { error } = await db.storage.from('post-pro-temp').upload(storagePath, buffer, { contentType: 'video/mp4', upsert: true })
  if (error) throw new Error(`Storage upload: ${error.message}`)

  const { data } = db.storage.from('post-pro-temp').getPublicUrl(storagePath)
  console.log(`[Schedule] Video uploaded to temp: ${data.publicUrl} (${buffer.length} bytes)`)
  return { url: data.publicUrl, tempPath: storagePath }
}

/** Portada del reel: la elegida en el panel (`parametros.portada_url`) o, si no eligió, la del estilo que dibujó el estudio. */
function portadaDe(post: any): string | null {
  const elegida = post.parametros?.portada_url
  if (typeof elegida === 'string' && /^https:\/\//.test(elegida)) return elegida
  const portadas: { url?: string; tipo?: string }[] = post.generacion?.estudio?.portadas || []
  const p = portadas.find((x) => x.tipo === 'estilo') || portadas[0]
  return p?.url && /^https:\/\//.test(p.url) ? p.url : null
}

// Max duration for serverless function (60s for Hobby, 300s for Pro)
/** Instagram sigue procesando el reel: la pieza espera la vuelta siguiente (no es error ni gasta intento). */
class SigueProcesando extends Error {}
const REEL_ESPERA_MAX_MS = 45 * 60e3

export const maxDuration = 300   // un reel de Instagram puede tardar más de 60 s en procesarse (2026-10-25: 504 → correo de fallo)

// Cron endpoint: processes scheduled publications
// Called every 5 minutes by Vercel Cron or n8n
// Protected by CRON_SECRET header or query param
export async function GET(request: NextRequest) {
  console.log('[Schedule] v4 — maxDuration 300')
  // Verify cron secret
  const authHeader = request.headers.get('authorization')
  const { searchParams } = new URL(request.url)
  const secret = authHeader?.replace('Bearer ', '') || searchParams.get('secret')
  const CRON_SECRET = process.env.CRON_SECRET || process.env.N8N_WEBHOOK_SECRET

  // n8n puede autenticarse con la credencial compartida (cabecera x-webhook-secret = N8N_WEBHOOK_SECRET_NUEVO)
  // en vez de mandar el secreto en la URL. El cron de Vercel sigue usando Authorization: Bearer CRON_SECRET.
  const cabecera = request.headers.get('x-webhook-secret')
  const nuevo = process.env.N8N_WEBHOOK_SECRET_NUEVO
  const porCabecera = !!nuevo && cabecera === nuevo
  if (!porCabecera && (!CRON_SECRET || !secret || secret !== CRON_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getServiceClient()
  const now = new Date().toISOString()

  // Rescate: piezas que quedaron en 'publicando' más de 15 min (la función se cortó) vuelven a la cola.
  // Las plataformas ya publicadas quedan en `resultado` y no se repiten.
  await db.from('publicaciones_programadas')
    .update({ estado: 'pendiente', updated_at: now })
    .eq('estado', 'publicando')
    .lt('updated_at', new Date(Date.now() - 15 * 60 * 1000).toISOString())

  // Series con votación (2026-11-01): una vez por hora se cuentan los votos de las partes publicadas y se encarga la siguiente.
  // Va después de responder (no frena la publicación) y nunca rompe el publicador.
  // Reels de prueba (2026-11-22): una vez por hora se eligen los ganadores de los grupos que ya cumplieron 24–72 h
  if (new Date().getUTCMinutes() < 10) after(() => evaluarPruebas(db).then((r) => { if (r.evaluados) console.log('[Reels de prueba]', JSON.stringify(r)) }).catch((e) => console.error('[Reels de prueba]', e.message)))
  if (new Date().getUTCMinutes() < 10) after(() => siguientesPartes(db).then((r) => { if (r.creadas.length || r.omitidos.length) console.log('[Series]', JSON.stringify(r)) }).catch((e) => console.error('[Series]', e.message)))

  // Aprobación automática (Byron, 2026-11-16: «no quiero tener nada retenido»): lo «por aprobar» de las cuentas que la tienen pasa a la cola
  await aprobarSolas(db).then((r) => { if (r.aprobadas) console.log('[Aprobación automática]', r.aprobadas) }).catch((e) => console.error('[Aprobación automática]', e.message))

  // Get pending scheduled posts where fecha_programada <= now
  const { data: pending } = await db
    .from('publicaciones_programadas')
    .select('*')
    .eq('estado', 'pendiente')
    .lte('fecha_programada', now)
    .order('fecha_programada', { ascending: true })
    .limit(2) // Máx. 2 por ejecución: la función tiene 60 s y cada reel puede tardar más de 30 s

  if (!pending || pending.length === 0) {
    return NextResponse.json({ success: true, processed: 0, message: 'No pending posts' })
  }

  const results: any[] = []

  const fichas = await fichasDeMarca(db).catch(() => [])
  for (const post of pending) {
    // Último control antes de Meta (2026-10-31): la pieza tiene que poder salir por su cuenta (marca de agua y lo que dice son de esa marca)
    const ficha = fichaPorCuenta(fichas, post.parametros?.cuenta_ig || process.env.META_INSTAGRAM_USER_ID)
    // Referentes (2026-11-07): foto de una obra que no es de 321 sin «referencia local» en la foto, la línea «Referente: …» al final del texto y parametros.referentes → no sale.
    const motivoRef = motivoReferentes(post)
    const motivoMarca = (ficha ? puedeSalirPor(post, ficha) : null) || motivoRef
    if (motivoMarca) {
      await db.from('publicaciones_programadas').update({ estado: 'error', error_mensaje: `No se publicó: ${motivoMarca}`, updated_at: new Date().toISOString() }).eq('id', post.id).eq('estado', 'pendiente')
      await registrarEvento(db, post.id, 'error_publicacion', { error: motivoMarca, control: motivoMarca === motivoRef ? 'referentes' : 'marca' }, { nombre: 'publicador', empresa_id: post.empresa_id })
      results.push({ id: post.id, status: 'bloqueada', error: motivoMarca })
      continue
    }
    // Series (dirección 2026-11-21): una parte no sale si su serie no está completa; vuelve a «por aprobar» con el motivo (no se queda trabando la cola)
    const motivoSer = await motivoSerie(db, post)
    if (motivoSer) {
      await db.from('publicaciones_programadas').update({ estado: 'por_aprobar', error_mensaje: `No se publicó: ${motivoSer}`, updated_at: new Date().toISOString() }).eq('id', post.id).eq('estado', 'pendiente')
      await registrarEvento(db, post.id, 'error_publicacion', { error: motivoSer, control: 'serie' }, { nombre: 'publicador', empresa_id: post.empresa_id })
      results.push({ id: post.id, status: 'bloqueada', error: motivoSer })
      continue
    }
    // Palabra fuera de Líneas y ofertas (orden 2 de dirección, 2026-11-23): vuelve a «por aprobar» con el motivo
    const motivoPal = esDeFabrica(post.parametros || {}) ? await motivoPalabra(db, post) : null
    if (motivoPal) {
      await db.from('publicaciones_programadas').update({ estado: 'por_aprobar', error_mensaje: `No se publicó: ${motivoPal}`, updated_at: new Date().toISOString() }).eq('id', post.id).eq('estado', 'pendiente')
      await registrarEvento(db, post.id, 'error_publicacion', { error: motivoPal, control: 'palabra' }, { nombre: 'publicador', empresa_id: post.empresa_id })
      results.push({ id: post.id, status: 'bloqueada', error: motivoPal })
      continue
    }
    // Toma atómica: si otra ejecución (n8n o el cron de Vercel) ya la tomó, se salta.
    const { data: tomada } = await db.from('publicaciones_programadas')
      .update({ estado: 'publicando', intentos: post.intentos + 1, updated_at: new Date().toISOString() })
      .eq('id', post.id).eq('estado', 'pendiente').select('id')
    if (!tomada?.length) continue

    // Plataformas que ya salieron en un intento anterior: no se vuelven a publicar (evita duplicados en Instagram).
    const previos: any[] = Array.isArray(post.resultado) ? post.resultado : []
    const yaPublicadas = new Set(previos.map((r: any) => r?.platform))

    const tempPaths: string[] = []
    try {
      const base = Array.isArray(post.plataformas) ? post.plataformas : ['instagram']
      // TikTok por Zernio (2026-11-24): un reel sale también en el TikTok de su marca si la ficha lo tiene y la llave está cargada.
      const tiktokMarca = fichaPorCuenta(fichas, post.parametros?.cuenta_ig || process.env.META_INSTAGRAM_USER_ID)?.contenido.redes?.tiktok || null
      const platforms = !base.includes('tiktok') && vaATiktok(post, tiktokMarca) ? [...base, 'tiktok'] : base
      const mediaUrls = Array.isArray(post.media_urls) ? post.media_urls : []

      // Call our own publish API internally
      const baseUrl = process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.NEXT_PUBLIC_SITE_URL || 'https://crm-321.vercel.app'

      const publishResults: any[] = [...previos]

      for (const platform of platforms) {
        if (yaPublicadas.has(platform)) continue
        // Use internal fetch to our publish endpoint
        const META_TOKEN = process.env.META_PAGE_ACCESS_TOKEN
        // Cuenta elegida al publicar desde Animaciones y Reels (parametros.cuenta_ig / pagina_id); si no hay, la de siempre (321 Inmobiliario).
        const IG_USER_ID = post.parametros?.cuenta_ig || process.env.META_INSTAGRAM_USER_ID
        const PAGE_ID = post.parametros?.pagina_id || process.env.META_PAGE_ID

        if (!META_TOKEN) throw new Error('META_PAGE_ACCESS_TOKEN not configured')

        // Inline publish logic to avoid auth issues with internal fetch
        let result: any = null

        if (platform === 'tiktok') {
          // Un fallo de TikTok no tumba lo de Instagram y Facebook: queda anotado en el resultado (con su motivo) y no se reintenta solo.
          result = tiktokMarca
            ? await publicarTiktokZernio({ url: mediaUrls[0], texto: post.caption || '', tiktok: tiktokMarca }).catch((e: Error) => ({ platform: 'tiktok', via: 'zernio', error: e.message }))
            : { platform: 'tiktok', via: 'zernio', error: 'La ficha de la marca no tiene TikTok' }
        }

        if (platform === 'instagram' && IG_USER_ID) {
          if (post.tipo === 'post') {
            const createRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ image_url: mediaUrls[0], caption: post.caption, access_token: META_TOKEN })
            })
            const createData = await createRes.json()
            if (createData.error) throw new Error(createData.error.message)

            // Poll for ready
            for (let i = 0; i < 30; i++) {
              const statusRes = await fetch(`https://graph.facebook.com/v22.0/${createData.id}?fields=status_code&access_token=${META_TOKEN}`)
              const statusData = await statusRes.json()
              if (statusData.status_code === 'FINISHED') break
              if (statusData.status_code === 'ERROR') throw new Error('Media container error')
              await new Promise(r => setTimeout(r, 2000))
            }

            const pubRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ creation_id: createData.id, access_token: META_TOKEN })
            })
            const pubData = await pubRes.json()
            if (pubData.error) throw new Error(pubData.error.message)
            result = { media_id: pubData.id, platform: 'instagram' }

          } else if (post.tipo === 'carrusel' && mediaUrls.length > 1) {
            const childIds = []
            // Texto alternativo de cada lámina (Fábrica de carruseles, 2026-10-28): parametros.alt_textos, en el orden de las láminas.
            // Si Meta no acepta alt_text en esa lámina, se reintenta sin él (publicar pesa más que el texto alternativo).
            const alts: string[] = Array.isArray(post.parametros?.alt_textos) ? post.parametros.alt_textos : []
            // Personas etiquetadas en cada lámina (2026-10-30): parametros.personas_etiquetadas = [{usuario, lamina, x, y}] → user_tags de esa lámina
            const etiquetas: { usuario: string; lamina: number; x: number; y: number }[] = Array.isArray(post.parametros?.personas_etiquetadas) ? post.parametros.personas_etiquetadas : []
            for (const [k, url] of mediaUrls.slice(0, 10).entries()) {
              const tags = etiquetas.filter((e) => e.lamina === k).map((e) => ({ username: e.usuario, x: e.x, y: e.y }))
              const hijo = async (conAlt: boolean) => (await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ image_url: url, is_carousel_item: true, ...(conAlt && alts[k] ? { alt_text: String(alts[k]).slice(0, 1000) } : {}),
                  ...(tags.length ? { user_tags: tags } : {}), access_token: META_TOKEN })
              })).json()
              let childData = await hijo(true)
              if (childData.error && alts[k] && /alt_text|param/i.test(childData.error.message || '')) childData = await hijo(false)
              if (childData.error) throw new Error(childData.error.message)
              // Poll child
              for (let i = 0; i < 30; i++) {
                const s = await fetch(`https://graph.facebook.com/v22.0/${childData.id}?fields=status_code&access_token=${META_TOKEN}`)
                const sd = await s.json()
                if (sd.status_code === 'FINISHED') break
                if (sd.status_code === 'ERROR') throw new Error('Carousel child error')
                await new Promise(r => setTimeout(r, 2000))
              }
              childIds.push(childData.id)
            }
            const carRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ media_type: 'CAROUSEL', caption: post.caption, children: childIds, access_token: META_TOKEN,
                // Colaboradores (hasta 3 cuentas que co-publican el carrusel), igual que en los reels
                ...(Array.isArray(post.parametros?.colaboradores) && post.parametros.colaboradores.length ? { collaborators: post.parametros.colaboradores.slice(0, 3) } : {}) })
            })
            const carData = await carRes.json()
            if (carData.error) throw new Error(carData.error.message)
            for (let i = 0; i < 30; i++) {
              const s = await fetch(`https://graph.facebook.com/v22.0/${carData.id}?fields=status_code&access_token=${META_TOKEN}`)
              const sd = await s.json()
              if (sd.status_code === 'FINISHED') break
              if (sd.status_code === 'ERROR') throw new Error('Carousel container error')
              await new Promise(r => setTimeout(r, 2000))
            }
            const pubRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ creation_id: carData.id, access_token: META_TOKEN })
            })
            const pubData = await pubRes.json()
            if (pubData.error) throw new Error(pubData.error.message)
            result = { media_id: pubData.id, platform: 'instagram' }

          } else if (post.tipo === 'story') {
            const esVideo = /\.(mp4|mov)(\?|$)/i.test(mediaUrls[0] || '')
            const createRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                media_type: 'STORIES',
                ...(esVideo ? { video_url: mediaUrls[0] } : { image_url: mediaUrls[0] }),
                access_token: META_TOKEN,
              })
            })
            const createData = await createRes.json()
            if (createData.error) throw new Error(`Story container: ${createData.error.message}`)
            let listo = false
            for (let i = 0; i < 60; i++) {
              const s = await fetch(`https://graph.facebook.com/v22.0/${createData.id}?fields=status_code&access_token=${META_TOKEN}`)
              const sd = await s.json()
              if (sd.status_code === 'FINISHED') { listo = true; break }
              if (sd.status_code === 'ERROR') throw new Error('Story processing error')
              await new Promise(r => setTimeout(r, 2000))
            }
            if (!listo) throw new Error('Story timeout')
            const pubRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ creation_id: createData.id, access_token: META_TOKEN })
            })
            const pubData = await pubRes.json()
            if (pubData.error) throw new Error(`Story publish: ${pubData.error.message}`)
            result = { media_id: pubData.id, platform: 'instagram', tipo: 'story' }

          } else if (post.tipo === 'reel') {
            // Reel — Resumable Upload (binary direct to Meta)
            const videoUrl = mediaUrls[0]
            console.log(`[Schedule] Reel resumable upload from: ${videoUrl}`)

            // Contenedor de un intento anterior (2026-11-11, reel del recargo con tarjeta: 3 intentos cortados en «Reel timeout»).
            // Meta a veces tarda más de 2 min en procesar un reel: el contenedor se guarda y la siguiente vuelta lo retoma en vez de subir otra vez.
            const previo = post.parametros?.ig_contenedor_reel as { id?: string; at?: string; via?: string } | undefined
            let containerId = '', via = previo?.via
            if (previo?.id && previo.at && Date.now() - new Date(previo.at).getTime() < 20 * 3600 * 1000) {
              const st = await fetch(`https://graph.facebook.com/v22.0/${previo.id}?fields=status_code&access_token=${META_TOKEN}`).then((r) => r.json()).catch(() => null)
              // Plan B (2026-11-11, mismo reel: el video subido se quedó «procesando» más de 15 min dentro de Meta). Si la subida lleva más de 8 min
              // trabada, se pide a Meta que descargue el video desde su enlace público (video_url): esa misma noche salió así en 2 min.
              const trabado = st?.status_code === 'IN_PROGRESS' && via !== 'url' && Date.now() - new Date(previo.at).getTime() > 8 * 60 * 1000
                && /^https:\/\//.test(videoUrl) && !/drive\.google\.com|lh3\.googleusercontent\.com/.test(videoUrl)
              if (trabado) {
                const b = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ media_type: 'REELS', video_url: videoUrl, caption: post.caption, access_token: META_TOKEN,
                    ...(portadaDe(post) ? { cover_url: portadaDe(post) } : {}), ...paramsPrueba(post.parametros),
                    ...(Array.isArray(post.parametros?.colaboradores) && post.parametros.colaboradores.length ? { collaborators: post.parametros.colaboradores.slice(0, 3) } : {}) }) }).then((r) => r.json())
                if (b.error) throw new Error(`Reel container (plan B): ${b.error.message}`)
                containerId = b.id; via = 'url'
                console.log(`[Schedule] Reel: subida trabada en ${previo.id}; plan B por enlace → ${b.id}`)
              } else if (st?.status_code === 'FINISHED' || st?.status_code === 'IN_PROGRESS') { containerId = previo.id; console.log(`[Schedule] Reel: retoma el contenedor ${previo.id} (${st.status_code})`) }
            }
            // Por enlace primero (2026-11-23, orden de dirección: 10 reels del 21 y 22-nov con 2 «Reel timeout» cada uno). La subida por archivo
            // dejaba el contenedor «procesando» para siempre y todos salían recién con el plan B por enlace, ~20 min tarde. Si el video tiene enlace
            // público (R2), Meta lo descarga solo; si Meta lo rechaza por formato (`url_error`), la vuelta siguiente lo sube como archivo recodificado.
            const porEnlace = /^https:\/\//.test(videoUrl) && !/drive\.google\.com|lh3\.googleusercontent\.com/.test(videoUrl) && previo?.via !== 'url_error'
            if (!containerId) {
            via = porEnlace ? 'url' : undefined
            // Step 1: Create container (por enlace o resumable)
            const crear = async () => (await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              // Portada (2026-10-26): la que eligió Byron en el panel; si no eligió, la del estilo (2026-10-27: sin elegir salía sin portada e
              // Instagram ponía el primer cuadro del video, a veces una palabra suelta). JPG público, se manda como cover_url.
              body: JSON.stringify({ media_type: 'REELS', ...(porEnlace ? { video_url: videoUrl } : { upload_type: 'resumable' }), caption: post.caption, access_token: META_TOKEN,
                ...(portadaDe(post) ? { cover_url: portadaDe(post) } : {}),
                // Reel de prueba (dirección 2026-11-22): solo lo ven quienes no siguen la cuenta; si rinde, Instagram lo pasa a los seguidores
                ...paramsPrueba(post.parametros),
                // Colaboradores elegidos al publicar (hasta 3 usuarios de Instagram; cada uno recibe la invitación y la acepta en su app)
                ...(Array.isArray(post.parametros?.colaboradores) && post.parametros.colaboradores.length ? { collaborators: post.parametros.colaboradores.slice(0, 3) } : {}) })
            })).json()
            let createData = await crear()
            // Si Instagram no acepta la pieza como reel de prueba (cuenta no elegible, colaboradores…), sale normal y queda anotado por qué
            if (createData.error && pruebaDe(post.parametros) && errorDePrueba(createData.error.message || '')) {
              post.parametros = { ...post.parametros, prueba_reel: { ...pruebaDe(post.parametros)!, sin_prueba: String(createData.error.message).slice(0, 200) } }
              await db.from('publicaciones_programadas').update({ parametros: post.parametros }).eq('id', post.id)
              createData = await crear()
            }
            if (createData.error) throw new Error(`Reel container: ${createData.error.message}`)
            containerId = createData.id
            if (!porEnlace) {
            // Step 2: Download video
            let videoBuffer: Buffer
            const isDriveUrl = /drive\.google\.com|lh3\.googleusercontent\.com/.test(videoUrl)
            if (isDriveUrl) {
              let fid = ''
              const m1 = videoUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/)
              const m2 = videoUrl.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
              if (m1) fid = m1[1]; else if (m2) fid = m2[1]
              const dlRes = await fetch(fid ? `https://drive.usercontent.google.com/download?id=${fid}&export=download` : videoUrl, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } })
              if (!dlRes.ok) throw new Error(`Drive download: ${dlRes.status}`)
              videoBuffer = Buffer.from(await dlRes.arrayBuffer())
            } else {
              const dlRes = await fetch(videoUrl)
              if (!dlRes.ok) throw new Error(`Video download: ${dlRes.status}`)
              videoBuffer = Buffer.from(await dlRes.arrayBuffer())
            }
            if (videoBuffer.length < 5000) throw new Error('Video too small')
            // Instagram solo acepta H.264 + AAC vertical de hasta 90 s: si el video no cumple, se recodifica antes de subirlo.
            const prep = await prepararReel(videoBuffer)
            if (prep.recodificado) console.log(`[Schedule] Reel recodificado (${prep.info.video}/${prep.info.audio} ${prep.info.ancho}x${prep.info.alto} ${Math.round(prep.info.segundos)}s)`)
            videoBuffer = prep.buffer

            // Step 3: Upload binary to rupload
            const upRes = await fetch(`https://rupload.facebook.com/ig-api-upload/v22.0/${containerId}`, {
              method: 'POST',
              headers: { 'Authorization': `OAuth ${META_TOKEN}`, 'offset': '0', 'file_size': String(videoBuffer.length), 'Content-Type': 'video/mp4' },
              body: new Uint8Array(videoBuffer),
            })
            const upData = await upRes.json()
            if (upData.error) throw new Error(`Reel upload: ${upData.error.message}`)
            }
            }

            // Step 4: Poll
            let reelReady = false
            for (let i = 0; i < 60; i++) {
              const s = await fetch(`https://graph.facebook.com/v22.0/${containerId}?fields=status_code,status&access_token=${META_TOKEN}`)
              const sd = await s.json()
              if (sd.status_code === 'FINISHED') { reelReady = true; break }
              if (sd.status_code === 'ERROR') {
                // Meta no aceptó el video por enlace (formato): la vuelta siguiente lo sube como archivo, recodificado
                if (via === 'url') {
                  post.parametros = { ...(post.parametros || {}), ig_contenedor_reel: { via: 'url_error', at: new Date().toISOString() } }
                  await db.from('publicaciones_programadas').update({ parametros: post.parametros }).eq('id', post.id)
                }
                throw new Error(`Reel processing: ${sd.status}`)
              }
              await new Promise(r => setTimeout(r, 2000))
            }
            if (!reelReady) {
              const desde = previo?.id === containerId && previo.at ? previo.at : new Date().toISOString()
              const parametros = { ...(post.parametros || {}), ig_contenedor_reel: { id: containerId, at: desde, ...(via ? { via } : {}) } }
              await db.from('publicaciones_programadas').update({ parametros }).eq('id', post.id)
              post.parametros = parametros
              // Meta sigue procesando: no es un fallo. La pieza espera la vuelta siguiente sin gastar intentos; pasados 45 min, sí es error.
              if (Date.now() - Date.parse(desde) < REEL_ESPERA_MAX_MS) throw new SigueProcesando(containerId)
              throw new Error('Reel timeout')
            }

            // Step 5: Publish
            const pubRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ creation_id: containerId, access_token: META_TOKEN })
            })
            const pubData = await pubRes.json()
            if (pubData.error) throw new Error(`Reel publish: ${pubData.error.message}`)
            result = { media_id: pubData.id, platform: 'instagram' }
          }
        }

        // Historia de la página de Facebook (foto o video 9:16): /photo_stories y /video_stories (lib/historia-facebook.ts).
        if (platform === 'facebook' && PAGE_ID && post.tipo === 'story') {
          const FB_TOKEN = await tokenDePagina(PAGE_ID, META_TOKEN)
          const esVideo = /\.(mp4|mov)(\?|$)/i.test(mediaUrls[0] || '')
          result = await publicarHistoriaFacebook({ pageId: PAGE_ID, token: FB_TOKEN, url: mediaUrls[0], esVideo, generadaConIA: !!post.parametros?.generada_con_ia })
        }

        if (platform === 'facebook' && PAGE_ID && post.tipo !== 'story') {
          const FB_TOKEN = await tokenDePagina(PAGE_ID, META_TOKEN) // la página exige su propio token, no el de usuario
          const isVideo = post.tipo === 'reel' || /\.(mp4|mov|avi)$/i.test(mediaUrls[0] || '')

          if (isVideo) {
            // Facebook Video — URL should already be direct (pre-processed)
            const fbRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/videos`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ file_url: mediaUrls[0], description: post.caption, access_token: FB_TOKEN })
            })
            const fbData = await fbRes.json()
            if (fbData.error) throw new Error(fbData.error.message)
            result = { post_id: fbData.id, platform: 'facebook' }
          } else if (mediaUrls.length === 1) {
            const fbRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/photos`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: mediaUrls[0], message: post.caption, access_token: FB_TOKEN })
            })
            const fbData = await fbRes.json()
            if (fbData.error) throw new Error(fbData.error.message)
            result = { post_id: fbData.id, platform: 'facebook' }
          } else {
            const photoIds = []
            for (const url of mediaUrls) {
              const pRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/photos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url, published: false, access_token: FB_TOKEN })
              })
              const pData = await pRes.json()
              if (pData.error) throw new Error(pData.error.message)
              photoIds.push(pData.id)
            }
            const params = new URLSearchParams()
            params.append('message', post.caption)
            params.append('access_token', FB_TOKEN)
            photoIds.forEach((id, i) => params.append(`attached_media[${i}]`, `{"media_fbid":"${id}"}`))
            const postRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/feed`, { method: 'POST', body: params })
            const postData = await postRes.json()
            if (postData.error) throw new Error(postData.error.message)
            result = { post_id: postData.id, platform: 'facebook' }
          }
        }

        // Una plataforma que debía salir y no produjo resultado (formato no soportado, carrusel de 1 imagen…) es un error,
        // no un "publicado".
        const debiaSalir = (platform === 'instagram' && IG_USER_ID) || (platform === 'facebook' && PAGE_ID) || platform === 'tiktok'
        if (!result && debiaSalir) throw new Error(`Formato '${post.tipo}' con ${mediaUrls.length} archivo(s) no se puede publicar en ${platform}`)
        if (result) {
          publishResults.push(result)
          // Se guarda al instante: si la siguiente plataforma falla, esta no se repite en el reintento.
          await db.from('publicaciones_programadas').update({ resultado: publishResults }).eq('id', post.id)
        }
      }

      // Register in publicaciones_postpro
      await db.from('publicaciones_postpro').insert({
        propiedad_source: post.propiedad_source,
        propiedad_id: post.propiedad_id,
        propiedad_nombre: post.propiedad_nombre,
        tipo: post.tipo,
        caption: post.caption,
        publicado_instagram: platforms.includes('instagram'),
        fecha_publicacion: new Date().toISOString(),
        created_by: post.created_by,
      })

      // Mark scheduled post as published (y se borra el error de un intento anterior: antes quedaba pegado y se veía «error» en una pieza ya publicada)
      await db.from('publicaciones_programadas')
        .update({ estado: 'publicado', resultado: publishResults, error_mensaje: null })
        .eq('id', post.id)
      await registrarEvento(db, post.id, 'publicada', { resultado: publishResults, intento: post.intentos + 1 }, { nombre: 'publicador', empresa_id: post.empresa_id })

      results.push({ id: post.id, status: 'published', results: publishResults })
      // Cuentas adicionales: ahora que la principal salió, se crean las copias para las demás (cada una pasa antes por su control de marca)
      await propagarACuentasExtra(db, post, fichas)

      // Cleanup temp video files
      for (const p of tempPaths) {
        try { await db.storage.from('post-pro-temp').remove([p]); console.log(`[Schedule] Cleaned: ${p}`) } catch {}
      }

    } catch (err: any) {
      if (err instanceof SigueProcesando) {
        // Vuelve a la cola sin sumar intento ni error: la vuelta siguiente retoma el mismo contenedor
        await db.from('publicaciones_programadas').update({ estado: 'pendiente', intentos: post.intentos, updated_at: new Date().toISOString() }).eq('id', post.id)
        results.push({ id: post.id, status: 'procesando', contenedor: err.message })
        for (const p of tempPaths) { try { await db.storage.from('post-pro-temp').remove([p]) } catch {} }
        continue
      }
      console.error(`[Schedule] Error publishing ${post.id}:`, err.message)
      const currentAttempts = post.intentos + 1
      // Si una red ya publicó y la otra agotó sus intentos, la pieza SÍ salió: se marca publicada y el fallo queda como aviso, no como error.
      const algunaSalio = ((post.resultado as unknown[]) || []).length > 0 || (await db.from('publicaciones_programadas').select('resultado').eq('id', post.id).single()).data?.resultado?.length > 0
      // «Reel timeout» no es un fallo del video: Meta sigue procesando y la siguiente vuelta retoma el contenedor guardado, por eso tiene más intentos.
      const limite = err.message === 'Reel timeout' ? 6 : 3
      const newState = currentAttempts >= limite ? (algunaSalio ? 'publicado' : 'error') : 'pendiente'
      await db.from('publicaciones_programadas')
        .update({ estado: newState, error_mensaje: newState === 'publicado' ? `Aviso: ${err.message}` : err.message, intentos: currentAttempts })
        .eq('id', post.id)
      await registrarEvento(db, post.id, newState === 'publicado' ? 'publicada' : 'error_publicacion',
        { error: String(err.message).slice(0, 500), intento: currentAttempts, reintenta: newState === 'pendiente' }, { nombre: 'publicador', empresa_id: post.empresa_id })
      results.push({ id: post.id, status: 'error', error: err.message, attempts: currentAttempts })
      if (newState === 'publicado') await propagarACuentasExtra(db, post, fichas)   // salió en una red aunque la otra falló: las copias también se crean

      // Cleanup temp files even on error
      for (const p of tempPaths) {
        try { await db.storage.from('post-pro-temp').remove([p]) } catch {}
      }
    }
  }

  // Con errores responde 500 para que n8n lo registre como fallo (antes siempre era 200 y nadie se enteraba).
  const conError = results.some((r) => r.status === 'error')
  return NextResponse.json({ success: !conError, processed: results.length, results }, { status: conError ? 500 : 200 })
}
