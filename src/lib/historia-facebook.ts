// Historias de la PÁGINA de Facebook (foto y video 9:16). Doc vigente de Meta: https://developers.facebook.com/docs/page-stories-api
// Permisos del token de página: pages_manage_posts + pages_read_engagement + pages_show_list, y que el usuario pueda CREATE_CONTENT en la página.
// Foto: sube la foto sin publicar (/photos published=false) y la publica con /photo_stories.
// Video: /video_stories upload_phase=start → sube a upload_url (rupload.facebook.com) → espera estado → upload_phase=finish. Máx. 60 s, 9:16.
const G = 'https://graph.facebook.com/v22.0'

export type ResultadoHistoriaFb = { post_id: string; platform: 'facebook'; tipo: 'story'; video_id?: string; photo_id?: string }

async function json(r: Response) {
  const j = await r.json().catch(() => ({}))
  if (j?.error) throw new Error(j.error.message || 'Error de Meta')
  return j
}

export async function publicarHistoriaFacebook(opts: { pageId: string; token: string; url: string; esVideo: boolean; generadaConIA?: boolean }): Promise<ResultadoHistoriaFb> {
  const { pageId, token, url, esVideo } = opts

  if (!esVideo) {
    const foto = await json(await fetch(`${G}/${pageId}/photos`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, published: false, access_token: token }),
    }))
    const hist = await json(await fetch(`${G}/${pageId}/photo_stories`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photo_id: foto.id, access_token: token }),
    }))
    if (!hist.success && !hist.post_id) throw new Error('Historia de foto en Facebook: Meta no confirmó la publicación')
    return { post_id: String(hist.post_id || foto.id), platform: 'facebook', tipo: 'story', photo_id: String(foto.id) }
  }

  const ini = await json(await fetch(`${G}/${pageId}/video_stories`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ upload_phase: 'start', access_token: token }),
  }))
  const videoId: string = ini.video_id
  const uploadUrl: string = ini.upload_url
  if (!videoId || !uploadUrl) throw new Error('Historia de video en Facebook: Meta no devolvió video_id/upload_url')

  // 1.º por URL pública (cabecera file_url); si Meta no la alcanza, se descarga y se sube el binario.
  let subido = false
  try {
    const up = await json(await fetch(uploadUrl, { method: 'POST', headers: { Authorization: `OAuth ${token}`, file_url: url } }))
    subido = up.success !== false
  } catch { /* se intenta binario */ }
  if (!subido) {
    const dl = await fetch(url)
    if (!dl.ok) throw new Error(`Historia de video en Facebook: no se pudo descargar el video (${dl.status})`)
    const buf = Buffer.from(await dl.arrayBuffer())
    if (buf.length < 5000) throw new Error('Historia de video en Facebook: video demasiado pequeño')
    await json(await fetch(uploadUrl, {
      method: 'POST',
      headers: { Authorization: `OAuth ${token}`, offset: '0', file_size: String(buf.length) },
      body: new Uint8Array(buf),
    }))
  }

  // Espera a que Meta termine de recibir el archivo (hasta ~2 min).
  let listo = false
  for (let i = 0; i < 60; i++) {
    const s = await json(await fetch(`${G}/${videoId}?fields=status&access_token=${token}`))
    const st = s.status?.video_status
    // El procesamiento arranca con `finish`: basta con que la subida esté completa (verificado con una prueba real el 2026-11-04).
    if (st === 'ready' || st === 'upload_complete' || s.status?.uploading_phase?.status === 'complete') { listo = true; break }
    if (st === 'error' || st === 'expired') {
      const msg = s.status?.processing_phase?.error?.message || s.status?.uploading_phase?.error?.message || st
      throw new Error(`Historia de video en Facebook: ${msg}`)
    }
    await new Promise((r) => setTimeout(r, 2000))
  }
  if (!listo) throw new Error('Historia de video en Facebook: tiempo agotado subiendo el video')

  const fin = await json(await fetch(`${G}/${pageId}/video_stories`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ video_id: videoId, upload_phase: 'finish', ...(opts.generadaConIA ? { is_ai_generated: true } : {}), access_token: token }),
  }))
  if (!fin.success && !fin.post_id) throw new Error('Historia de video en Facebook: Meta no confirmó la publicación')
  return { post_id: String(fin.post_id || videoId), platform: 'facebook', tipo: 'story', video_id: videoId }
}

/** Validación SIN publicar: ¿el token de página puede publicar historias? Lee permisos y tareas; no crea nada. */
export async function validarHistoriasFacebook(pageId: string, tokenUsuario: string, tokenPagina: string) {
  const out: Record<string, unknown> = { pagina: pageId, token_de_pagina_distinto_al_de_usuario: tokenPagina !== tokenUsuario }
  try {
    const p = await json(await fetch(`${G}/me/permissions?access_token=${tokenUsuario}`))
    const concedidos = (p.data || []).filter((x: { status: string }) => x.status === 'granted').map((x: { permission: string }) => x.permission)
    out.permisos_usuario = concedidos
    out.faltan = ['pages_manage_posts', 'pages_read_engagement', 'pages_show_list'].filter((x) => !concedidos.includes(x))
  } catch (e) { out.permisos_error = (e as Error).message }
  try {
    const c = await json(await fetch(`${G}/me/accounts?fields=id,name,tasks&limit=100&access_token=${tokenUsuario}`))
    const mia = (c.data || []).find((x: { id: string }) => x.id === pageId)
    out.nombre = mia?.name; out.tareas = mia?.tasks
    out.puede_crear_contenido = Array.isArray(mia?.tasks) ? mia.tasks.includes('CREATE_CONTENT') : 'desconocido'
  } catch (e) { out.tareas_error = (e as Error).message }
  try {
    const s = await json(await fetch(`${G}/${pageId}/stories?limit=1&access_token=${tokenPagina}`))
    out.lectura_historias = 'ok'; out.historias_visibles = (s.data || []).length
  } catch (e) { out.lectura_historias_error = (e as Error).message }
  return out
}
