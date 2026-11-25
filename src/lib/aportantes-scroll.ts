'use client'
// Bloqueo del scroll de /aportantes mientras hay un popup abierto. La página usa Lenis (scroll suave) y depende de
// `overflow-x: clip` en html y body para sus escenas pegadas (sticky): tocar `body.style.overflow` lo borra y la página se
// «cuelga» al cerrar el popup. Aquí se detiene Lenis y, sin Lenis («reducir movimiento»), se bloquea solo el eje vertical de html.
type Lenis = { stop: () => void; start: () => void }
let lenis: Lenis | null = null
let bloqueos = 0
let antesY = ''

export function registrarLenis(l: Lenis | null) { lenis = l }

export function bloquearScroll() {
  if (bloqueos++ > 0) return
  if (lenis) lenis.stop()
  else { antesY = document.documentElement.style.overflowY; document.documentElement.style.overflowY = 'hidden' }
}

export function liberarScroll() {
  if (bloqueos === 0 || --bloqueos > 0) return
  if (lenis) lenis.start()
  else document.documentElement.style.overflowY = antesY
}
