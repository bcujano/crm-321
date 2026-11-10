// Lee los «Guardado» de la cuenta de Instagram con sesión abierta en ESTA pestaña (https://www.instagram.com/...).
// Se pega/ejecuta en la página de Instagram (consola, o la herramienta de JavaScript del navegador de la tarea programada).
// La API oficial de Meta no entrega guardados: esto usa la misma llamada interna que la web de Instagram, con pausa entre páginas.
// Entrada: window.__conocidos = ['CODIGO1', ...] (los que el CRM ya tiene; se pide con enviar-guardados.mjs --conocidos <cuenta>).
// Para al encontrar 6 conocidos seguidos o al llegar a window.__tope (por defecto 40). Devuelve { cuenta, items } compacto.
(async () => {
  const H = { 'X-IG-App-ID': '936619743392459' }
  const conocidos = new Set(window.__conocidos || [])
  const tope = window.__tope || 40
  // 2026-11-10: /api/v1/accounts/current_user/ ya devuelve HTML y /users/<id>/info/ da 429: la cuenta se lee de la propia página
  // (el primer "username" del HTML es el de la sesión). window.__cuenta lo fuerza si hiciera falta.
  const cuenta = window.__cuenta || (document.documentElement.innerHTML.match(/"username":"([a-z0-9._]+)"/i) || [])[1]
  if (!cuenta) return { error: 'No hay sesión de Instagram en esta pestaña: inicia sesión con la cuenta y vuelve a correrlo.' }
  const mejor = (m) => m?.image_versions2?.candidates?.[0]?.url || null
  const items = []
  let maxId = '', seguidosConocidos = 0, paginas = 0
  while (items.length < tope && paginas < 10) {
    const r = await fetch(`/api/v1/feed/saved/posts/${maxId ? `?max_id=${encodeURIComponent(maxId)}` : ''}`, { headers: H, credentials: 'include' })
    if (!r.ok) return { cuenta, items, error: `Instagram respondió ${r.status} en la página ${paginas + 1}` }
    const j = await r.json()
    paginas++
    for (const it of j.items || []) {
      const m = it.media || {}
      if (!m.code) continue
      if (conocidos.has(m.code)) { if (++seguidosConocidos >= 6) break; continue }
      seguidosConocidos = 0
      const carrusel = m.media_type === 8 || (m.carousel_media || []).length > 0
      const reel = m.media_type === 2 || m.product_type === 'clips'
      items.push({
        codigo: m.code, usuario: m.user?.username || '', formato: carrusel ? 'carrusel' : reel ? 'reel' : 'foto',
        texto: (m.caption?.text || '').slice(0, 1500), miniatura: mejor(m) || mejor((m.carousel_media || [])[0]),
        video: reel ? (m.video_versions?.[0]?.url || null) : null, segundos: m.video_duration || null,
        imagenes: carrusel ? (m.carousel_media || []).filter((c) => c.media_type === 1).map(mejor).filter(Boolean).slice(0, 10) : [],
      })
      if (items.length >= tope) break
    }
    if (seguidosConocidos >= 6 || !j.more_available || !j.next_max_id) break
    maxId = j.next_max_id
    await new Promise((s) => setTimeout(s, 2500 + Math.random() * 1500))   // pausa: como una persona que baja la lista
  }
  return { cuenta, items }
})()
