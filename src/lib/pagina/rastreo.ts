'use client'
// Rastreo de la visita en el navegador (doc 35 §14). Una visita = una fila en pagina_sesiones; se manda un latido cada 20 s solo si
// algo cambió y otro al cerrar o cambiar de pestaña (sendBeacon). En vista previa no mide nada.
// Mide: secciones que tuvo en pantalla, % de la página que vio, tiempo a la vista, cada clic en un enlace o botón (con su texto)
// y los eventos con nombre (WhatsApp, registro, «Lo quiero», pedido, compra…).
import type { EventoSesion } from './medicion'

type Estado = {
  id: string | null; anonimo: string; slug: string; pase: () => string | null
  t0: number; visible: number; desde: number | null
  profundidad: number; secciones: string[]; nuevasSecc: string[]; pendientes: EventoSesion[]; cambio: boolean
}
let st: Estado | null = null
let pronto = 0

const segundos = () => {
  if (!st) return 0
  const extra = st.desde != null ? Date.now() - st.desde : 0
  return Math.round((st.visible + extra) / 1000)
}

function anonimoDe(slug: string) {
  const k = `anon_${slug}`
  try {
    let v = localStorage.getItem(k)
    if (!v) { v = (crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`); localStorage.setItem(k, v) }
    return v
  } catch { return `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
}

function enviar(final = false) {
  if (!st?.id || (!st.cambio && !final)) return
  const cuerpo = JSON.stringify({ accion: 'latido', id: st.id, anonimo: st.anonimo, pase: st.pase(), segundos: segundos(), profundidad: st.profundidad, secciones: st.nuevasSecc, eventos: st.pendientes })
  st.pendientes = []; st.nuevasSecc = []; st.cambio = false
  if (final && navigator.sendBeacon) navigator.sendBeacon('/api/publico/pagina/sesion', new Blob([cuerpo], { type: 'application/json' }))
  else fetch('/api/publico/pagina/sesion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo, keepalive: true }).catch(() => undefined)
}

/** Registra un evento con nombre en la visita (WhatsApp, registro, «Lo quiero»…). */
export function marcar(e: string, d?: string) {
  if (!st) return
  st.pendientes.push({ s: segundos(), e, d: d?.slice(0, 80) })
  st.cambio = true
  // Lo que deja plata o contacto se manda enseguida: puede irse a WhatsApp y no volver.
  // Se juntan los eventos de un mismo toque (el clic, «Lo quiero» y WhatsApp salen juntos) en un solo envío.
  if (['clic_whatsapp', 'registro', 'pedido', 'compra', 'lo_quiero'].includes(e)) { clearTimeout(pronto); pronto = window.setTimeout(() => enviar(), 400) }
}

/** Empieza a medir la visita. Devuelve la función para dejar de medir. */
export function iniciarRastreo(o: { slug: string; pagina: string; pase: () => string | null; utm: Record<string, string>; idioma: string }) {
  if (st) return () => undefined
  const anonimo = anonimoDe(o.slug)
  st = { id: null, anonimo, slug: o.slug, pase: o.pase, t0: Date.now(), visible: 0, desde: document.hidden ? null : Date.now(), profundidad: 0, secciones: [], nuevasSecc: [], pendientes: [], cambio: false }
  const yo = st
  fetch('/api/publico/pagina/sesion', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accion: 'inicio', slug: o.slug, anonimo, pase: o.pase(), pagina: o.pagina, utm: o.utm, referer: document.referrer, idioma: o.idioma, pantalla: `${window.innerWidth}x${window.innerHeight}` }),
  }).then((r) => r.json()).then((j) => { if (st === yo && j?.id) { yo.id = j.id; yo.cambio = true } }).catch(() => undefined)

  // Secciones: la que ocupa el centro de la pantalla cuenta como vista.
  const io = new IntersectionObserver((es) => {
    for (const x of es) {
      if (!x.isIntersecting || !st) continue
      const id = (x.target as HTMLElement).id || (x.target as HTMLElement).dataset.seccion || ''
      if (id && !st.secciones.includes(id)) { st.secciones.push(id); st.nuevasSecc.push(id); st.cambio = true }
    }
  }, { rootMargin: '-45% 0px -45% 0px' })
  // El tema se carga aparte: se vuelve a buscar secciones un rato (observar dos veces el mismo elemento no hace nada).
  const escanear = () => document.querySelectorAll('section[id], [data-seccion], div#mas, div#proyecto').forEach((el) => io.observe(el))
  escanear()
  const tandas = [1500, 4000, 9000].map((ms) => window.setTimeout(escanear, ms))

  let pend = 0
  const alScroll = () => {
    if (pend) return
    pend = requestAnimationFrame(() => {
      pend = 0
      if (!st) return
      const h = document.documentElement.scrollHeight - window.innerHeight
      const p = h > 0 ? Math.round((window.scrollY / h) * 100) : 100
      if (p > st.profundidad) { st.profundidad = Math.min(100, p); st.cambio = true }
    })
  }
  // Cada clic en un enlace o botón queda con su texto (o a dónde lleva).
  const alClic = (ev: MouseEvent) => {
    const el = (ev.target as HTMLElement | null)?.closest?.('a,button') as HTMLAnchorElement | HTMLButtonElement | null
    if (!el || !st) return
    const texto = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim()
    const href = el instanceof HTMLAnchorElement ? el.getAttribute('href') || '' : ''
    const destino = href.startsWith('https://wa.me') ? 'WhatsApp' : href.replace(/\?.*$/, '')
    marcar('clic', [texto.slice(0, 50), destino && destino !== texto ? `→ ${destino.slice(0, 40)}` : ''].filter(Boolean).join(' '))
  }
  const alVer = () => {
    if (!st) return
    if (document.hidden) { if (st.desde != null) { st.visible += Date.now() - st.desde; st.desde = null }; st.cambio = true; enviar(true) }
    else if (st.desde == null) st.desde = Date.now()
  }
  const alSalir = () => { if (st) { st.pendientes.push({ s: segundos(), e: 'salida' }); st.cambio = true; enviar(true) } }
  window.addEventListener('scroll', alScroll, { passive: true })
  document.addEventListener('click', alClic, true)
  document.addEventListener('visibilitychange', alVer)
  window.addEventListener('pagehide', alSalir)
  const reloj = window.setInterval(() => enviar(), 20_000)
  return () => {
    io.disconnect(); cancelAnimationFrame(pend); clearInterval(reloj); tandas.forEach(clearTimeout)
    window.removeEventListener('scroll', alScroll); document.removeEventListener('click', alClic, true)
    document.removeEventListener('visibilitychange', alVer); window.removeEventListener('pagehide', alSalir)
    enviar(true); st = null
  }
}
