import { publicarHistoriaFacebook } from '@/lib/historia-facebook'
import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth-helpers'
import { tokenDePagina } from '@/lib/meta-pagina'
import { clienteDe } from '@/lib/cliente-empresa'
import { registrarEvento } from '@/lib/marketing/eventos'

// Convert Google Drive URL to direct download, upload to Supabase Storage, return public URL
async function ensureDirectVideoUrl(url: string, db: any): Promise<{ url: string; tempPath?: string }> {
  const isDrive = /drive\.google\.com|lh3\.googleusercontent\.com/.test(url)
  if (!isDrive) return { url } // Already a direct URL

  console.log(`[Publish] Converting Drive video to direct URL: ${url}`)

  // Extract file ID from various Drive URL formats
  let fileId = ''
  const m1 = url.match(/drive\.google\.com\/file\/d\/([^/]+)/)
  const m2 = url.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
  const m3 = url.match(/drive\.google\.com\/open\?id=([^&]+)/)
  if (m1) fileId = m1[1]
  else if (m2) fileId = m2[1]
  else if (m3) fileId = m3[1]
  if (!fileId) return { url }

  // Use the direct usercontent URL (avoids redirect issues on serverless)
  const downloadUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download`
  console.log(`[Publish] Downloading from: ${downloadUrl}`)

  const response = await fetch(downloadUrl, {
    redirect: 'follow',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CRM321/1.0)' },
  })

  if (!response.ok) {
    // Fallback: try the old URL format
    const fallbackUrl = `https://drive.google.com/uc?export=download&id=${fileId}`
    console.log(`[Publish] Primary failed, trying fallback: ${fallbackUrl}`)
    const fallbackRes = await fetch(fallbackUrl, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (!fallbackRes.ok) throw new Error(`Drive download failed: ${response.status} / ${fallbackRes.status}`)
    const buffer = Buffer.from(await fallbackRes.arrayBuffer())
    return uploadToTemp(buffer, db)
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  return uploadToTemp(buffer, db)
}

async function uploadToTemp(buffer: Buffer, db: any): Promise<{ url: string; tempPath: string }> {
  const contentType = 'video/mp4'
  console.log(`[Publish] Downloaded ${buffer.length} bytes`)

  if (buffer.length < 5000) {
    // Check if it's an HTML confirmation page
    const text = buffer.toString('utf8').substring(0, 200)
    if (text.includes('html') || text.includes('confirm')) {
      throw new Error('Google Drive requires download confirmation. The file must be publicly shared without restriction.')
    }
    throw new Error(`Downloaded file too small (${buffer.length} bytes) — may not be valid video`)
  }

  const storagePath = `temp/${Date.now()}-video.mp4`
  const { error } = await db.storage.from('post-pro-temp').upload(storagePath, buffer, { contentType, upsert: true })
  if (error) throw new Error(`Storage upload: ${error.message}`)

  const { data } = db.storage.from('post-pro-temp').getPublicUrl(storagePath)
  console.log(`[Publish] Video uploaded to temp: ${data.publicUrl} (${buffer.length} bytes)`)
  return { url: data.publicUrl, tempPath: storagePath }
}

// Cleanup temporary storage files
async function cleanupTempFiles(db: any, paths: string[]) {
  for (const p of paths) {
    try {
      await db.storage.from('post-pro-temp').remove([p])
      console.log(`[Publish] Cleaned up: ${p}`)
    } catch { /* ignore cleanup errors */ }
  }
}

// Max duration for serverless function
export const maxDuration = 60

// Poll Instagram media container until status is FINISHED (or ERROR/timeout)
async function waitForMediaReady(containerId: string, token: string, maxAttempts = 30): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch(
      `https://graph.facebook.com/v22.0/${containerId}?fields=status_code,status&access_token=${token}`
    )
    const data = await res.json()
    console.log(`[IG Publish] Container ${containerId} status: ${data.status_code || data.status || 'unknown'} (attempt ${i + 1})`)

    if (data.status_code === 'FINISHED') return
    if (data.status_code === 'ERROR') {
      throw new Error(`Media container error: ${data.status || 'Unknown error'}`)
    }
    // Wait 2 seconds between polls
    await new Promise(r => setTimeout(r, 2000))
  }
  throw new Error('Timeout: media container not ready after 60 seconds')
}

export async function POST(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const db = await clienteDe(auth)
  const tempPaths: string[] = [] // Track temp files for cleanup

  try {
    const body = await request.json()
    const { platform, content_type, caption, media_urls, property_id, property_name, property_source } = body

    if (!platform || !caption || !media_urls?.length) {
      return NextResponse.json({ error: 'platform, caption y media_urls son requeridos' }, { status: 400 })
    }

    // For reels/videos, convert Drive URLs to direct URLs via temp storage
    const isVideo = content_type === 'reel' || content_type === 'story'
    const processedUrls = [...media_urls]
    if (isVideo) {
      for (let i = 0; i < processedUrls.length; i++) {
        const result = await ensureDirectVideoUrl(processedUrls[i], db)
        processedUrls[i] = result.url
        if (result.tempPath) tempPaths.push(result.tempPath)
      }
    }

    const META_TOKEN = process.env.META_PAGE_ACCESS_TOKEN
    const IG_USER_ID = process.env.META_INSTAGRAM_USER_ID
    const PAGE_ID = process.env.META_PAGE_ID

    let result: any = null

    if (platform === 'instagram') {
      if (!META_TOKEN || !IG_USER_ID) {
        return NextResponse.json({ error: 'Instagram no configurado. Falta META_PAGE_ACCESS_TOKEN o META_INSTAGRAM_USER_ID' }, { status: 500 })
      }

      if (content_type === 'post') {
        // Single image post
        const createRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_url: media_urls[0],
            caption,
            access_token: META_TOKEN,
          })
        })
        const createData = await createRes.json()
        if (createData.error) throw new Error(createData.error.message)

        // Wait for container to be ready
        await waitForMediaReady(createData.id, META_TOKEN)

        const publishRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: createData.id,
            access_token: META_TOKEN,
          })
        })
        const publishData = await publishRes.json()
        if (publishData.error) throw new Error(publishData.error.message)
        result = { media_id: publishData.id, platform: 'instagram' }

      } else if (content_type === 'carrusel') {
        // Carousel: create children containers, wait for each, then carousel container, then publish
        const childrenIds = []
        for (const url of media_urls.slice(0, 10)) {
          const isVideo = /\.(mp4|mov|avi)$/i.test(url)
          const childRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...(isVideo ? { media_type: 'VIDEO', video_url: url } : { image_url: url }),
              is_carousel_item: true,
              access_token: META_TOKEN,
            })
          })
          const childData = await childRes.json()
          if (childData.error) throw new Error(`Carousel item error: ${childData.error.message}`)
          // Wait for each child container
          await waitForMediaReady(childData.id, META_TOKEN)
          childrenIds.push(childData.id)
        }

        const carouselRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'CAROUSEL',
            caption,
            children: childrenIds,
            access_token: META_TOKEN,
          })
        })
        const carouselData = await carouselRes.json()
        if (carouselData.error) throw new Error(carouselData.error.message)

        // Wait for carousel container
        await waitForMediaReady(carouselData.id, META_TOKEN)

        const publishRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: carouselData.id,
            access_token: META_TOKEN,
          })
        })
        const publishData = await publishRes.json()
        if (publishData.error) throw new Error(publishData.error.message)
        result = { media_id: publishData.id, platform: 'instagram' }

      } else if (content_type === 'reel' || content_type === 'story') {
        // Video/Reel — Resumable Upload (binary direct to Meta servers)
        // Step 1: Create resumable container
        const createRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'REELS',
            upload_type: 'resumable',
            caption,
            access_token: META_TOKEN,
          })
        })
        const createData = await createRes.json()
        if (createData.error) throw new Error(`Reel container: ${createData.error.message}`)
        const containerId = createData.id
        console.log(`[IG Reel] Container created: ${containerId}`)

        // Step 2: Download video binary
        const videoUrl = processedUrls[0]
        let videoBuffer: Buffer
        const isDrive = /drive\.google\.com|lh3\.googleusercontent\.com/.test(videoUrl)
        if (isDrive) {
          let fileId = ''
          const m1 = videoUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/)
          const m2 = videoUrl.match(/lh3\.googleusercontent\.com\/d\/([^?/]+)/)
          const m3 = videoUrl.match(/drive\.google\.com\/open\?id=([^&]+)/)
          if (m1) fileId = m1[1]; else if (m2) fileId = m2[1]; else if (m3) fileId = m3[1]
          const dlUrl = fileId ? `https://drive.usercontent.google.com/download?id=${fileId}&export=download` : videoUrl
          const dlRes = await fetch(dlUrl, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } })
          if (!dlRes.ok) throw new Error(`Drive download failed: ${dlRes.status}`)
          videoBuffer = Buffer.from(await dlRes.arrayBuffer())
        } else {
          const dlRes = await fetch(videoUrl)
          if (!dlRes.ok) throw new Error(`Video download failed: ${dlRes.status}`)
          videoBuffer = Buffer.from(await dlRes.arrayBuffer())
        }
        console.log(`[IG Reel] Video downloaded: ${videoBuffer.length} bytes`)
        if (videoBuffer.length < 5000) throw new Error('Video too small or invalid')

        // Step 3: Upload binary to rupload.facebook.com
        const uploadRes = await fetch(`https://rupload.facebook.com/ig-api-upload/v22.0/${containerId}`, {
          method: 'POST',
          headers: {
            'Authorization': `OAuth ${META_TOKEN}`,
            'offset': '0',
            'file_size': String(videoBuffer.length),
            'Content-Type': 'video/mp4',
          },
          body: new Uint8Array(videoBuffer),
        })
        const uploadData = await uploadRes.json()
        console.log(`[IG Reel] Upload response:`, JSON.stringify(uploadData))
        if (uploadData.error) throw new Error(`Reel upload: ${uploadData.error.message}`)

        // Step 4: Wait for processing
        await waitForMediaReady(containerId, META_TOKEN, 60)

        // Step 5: Publish
        const publishRes = await fetch(`https://graph.facebook.com/v22.0/${IG_USER_ID}/media_publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: containerId,
            access_token: META_TOKEN,
          })
        })
        const publishData = await publishRes.json()
        if (publishData.error) throw new Error(`Reel publish: ${publishData.error.message}`)
        result = { media_id: publishData.id, platform: 'instagram' }
      }
    }

    if (platform === 'facebook') {
      if (!META_TOKEN || !PAGE_ID) {
        return NextResponse.json({ error: 'Facebook no configurado. Falta META_PAGE_ACCESS_TOKEN o META_PAGE_ID' }, { status: 500 })
      }

      const FB_TOKEN = await tokenDePagina(PAGE_ID, META_TOKEN) // la página exige su propio token, no el de usuario

      const isVideo = media_urls[0] && /\.(mp4|mov|avi)$/i.test(media_urls[0])

      if (content_type === 'story') {
        result = await publicarHistoriaFacebook({ pageId: PAGE_ID, token: FB_TOKEN, url: processedUrls[0] || media_urls[0], esVideo: !!isVideo })
      } else if (isVideo) {
        const fbRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/videos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file_url: processedUrls[0],
            description: caption,
            access_token: FB_TOKEN,
          })
        })
        const fbData = await fbRes.json()
        if (fbData.error) throw new Error(fbData.error.message)
        result = { post_id: fbData.id, platform: 'facebook' }
      } else if (media_urls.length === 1) {
        const fbRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: media_urls[0],
            message: caption,
            access_token: FB_TOKEN,
          })
        })
        const fbData = await fbRes.json()
        if (fbData.error) throw new Error(fbData.error.message)
        result = { post_id: fbData.id, platform: 'facebook' }
      } else {
        // Multiple photos - upload each unpublished, then create multi-photo post
        const photoIds = []
        for (const url of media_urls) {
          const photoRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/photos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url,
              published: false,
              access_token: FB_TOKEN,
            })
          })
          const photoData = await photoRes.json()
          if (photoData.error) throw new Error(photoData.error.message)
          photoIds.push(photoData.id)
        }

        // Facebook multi-photo requires form-urlencoded format for attached_media
        const params = new URLSearchParams()
        params.append('message', caption)
        params.append('access_token', FB_TOKEN)
        photoIds.forEach((id, i) => {
          params.append(`attached_media[${i}]`, `{"media_fbid":"${id}"}`)
        })

        const postRes = await fetch(`https://graph.facebook.com/v22.0/${PAGE_ID}/feed`, {
          method: 'POST',
          body: params,
        })
        const postData = await postRes.json()
        if (postData.error) throw new Error(postData.error.message)
        result = { post_id: postData.id, platform: 'facebook' }
      }
    }

    // Register publication in database
    if (result) {
      await db.from('publicaciones_postpro').insert({
        propiedad_source: property_source || 'properties',
        propiedad_id: property_id || 'unknown',
        propiedad_nombre: property_name || 'Sin nombre',
        tipo: content_type,
        caption,
        publicado_instagram: platform === 'instagram',
        fecha_publicacion: new Date().toISOString(),
        created_by: auth.agent.id,
      })
      // Trazabilidad (2026-10-30): lo publicado directo desde Post PRO también queda en la cola con su ficha e historial
      const { data: fila } = await db.from('publicaciones_programadas').insert({
        origen: 'manual', estado: 'publicado', tipo: content_type === 'image' ? 'post' : content_type || 'post', linea: 'inmobiliario',
        propiedad_source: property_source || 'properties', propiedad_id: property_id || 'unknown', propiedad_nombre: property_name || 'Sin nombre',
        caption, media_urls, plataformas: [platform], fecha_programada: new Date().toISOString(), resultado: [result],
        parametros: { origen: 'manual', herramienta: 'postpro' }, requiere_aprobacion: false, aprobado_por: auth.agent.id, aprobado_at: new Date().toISOString(),
        created_by: auth.agent.id,
      }).select('id').single()
      if (fila?.id) await registrarEvento(db, fila.id, 'publicada', { herramienta: 'postpro', directo: true, resultado: [result] }, { id: auth.agent.id })
    }

    // Cleanup temporary files
    if (tempPaths.length > 0) await cleanupTempFiles(db, tempPaths)

    return NextResponse.json({ success: true, result })
  } catch (error: any) {
    console.error('Publish error:', error)
    // Cleanup even on error
    if (tempPaths.length > 0) await cleanupTempFiles(db, tempPaths)
    return NextResponse.json({ error: error.message || 'Error al publicar' }, { status: 500 })
  }
}
