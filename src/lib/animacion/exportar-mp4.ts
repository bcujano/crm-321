// Exporta una animación (HTML + CSS, sin scripts) a MP4 en el NAVEGADOR de quien la pide: no gasta servidor ni créditos.
// Método: se carga la animación en un iframe oculto (sin scripts), se detiene el reloj de todas las animaciones, se avanza fotograma a fotograma
// (Web Animations API), cada fotograma se dibuja en un canvas (estilos calculados + SVG) y se codifica en H.264 con WebCodecs; mp4-muxer arma el archivo.
// Requiere Chrome, Edge o Safari recientes (WebCodecs). Si el navegador no lo soporta, se avisa.
import { ArrayBufferTarget, Muxer } from 'mp4-muxer'

export const puedeExportarMp4 = () => typeof window !== 'undefined' && 'VideoEncoder' in window

/** Dibuja el estado ACTUAL del documento (con las animaciones detenidas en un instante) en un canvas: copia los estilos calculados a cada elemento y los pinta vía SVG. */
async function pintar(doc: Document, ancho: number, alto: number): Promise<HTMLCanvasElement> {
  const win = doc.defaultView!
  const cuerpo = doc.body.cloneNode(true) as HTMLElement
  const originales = [doc.body, ...Array.from(doc.body.querySelectorAll('*'))]
  const copias = [cuerpo, ...Array.from(cuerpo.querySelectorAll('*'))]
  originales.forEach((o, i) => {
    const cs = win.getComputedStyle(o); let css = ''
    for (let k = 0; k < cs.length; k++) { const n = cs[k]; css += `${n}:${cs.getPropertyValue(n)};` }
    copias[i].setAttribute('style', css + 'animation:none !important;transition:none !important;')
  })
  cuerpo.querySelectorAll('style,script').forEach((n) => n.remove())
  const fondo = win.getComputedStyle(doc.documentElement).backgroundColor
  cuerpo.style.margin = '0'; cuerpo.style.width = `${ancho}px`; cuerpo.style.height = `${alto}px`; cuerpo.style.background = fondo === 'rgba(0, 0, 0, 0)' ? win.getComputedStyle(doc.body).backgroundColor : fondo
  const xml = new XMLSerializer().serializeToString(cuerpo)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}"><foreignObject x="0" y="0" width="${ancho}" height="${alto}">${xml}</foreignObject></svg>`
  const img = new Image()
  await new Promise<void>((ok, mal) => { img.onload = () => ok(); img.onerror = () => mal(new Error('No se pudo pintar un cuadro.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) })
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto
  c.getContext('2d')!.drawImage(img, 0, 0)
  return c
}

const par = (n: number) => Math.max(2, Math.round(n / 2) * 2)   // H.264 pide medidas pares

export async function exportarMp4(html: string, ancho: number, alto: number, opciones: { fps?: number; maxSegundos?: number; alProgreso?: (p: number) => void } = {}): Promise<Blob> {
  if (!puedeExportarMp4()) throw new Error('Tu navegador no puede crear MP4 (usa Chrome o Edge actualizados).')
  const fps = opciones.fps || 30, maxMs = (opciones.maxSegundos || 10) * 1000
  const W = par(ancho), H = par(alto)
  const marco = document.createElement('iframe')
  marco.setAttribute('sandbox', 'allow-same-origin')            // sin scripts: solo se necesita leer los estilos para pintar
  marco.style.cssText = `position:fixed;left:-99999px;top:0;width:${ancho}px;height:${alto}px;border:0;visibility:hidden`
  marco.srcdoc = html
  document.body.appendChild(marco)
  try {
    await new Promise<void>((ok, mal) => { marco.onload = () => ok(); setTimeout(() => mal(new Error('La animación no cargó.')), 15000) })
    const doc = marco.contentDocument!
    await new Promise((r) => setTimeout(r, 150))
    const anims = doc.getAnimations()
    if (!anims.length) throw new Error('La animación no tiene movimiento que exportar.')
    // Duración: lo que dura la última animación (las infinitas cuentan un ciclo); tope de seguridad.
    let duracion = 0
    for (const a of anims) {
      const t = a.effect!.getComputedTiming()
      const fin = Number.isFinite(t.endTime as number) ? (t.endTime as number) : (t.delay || 0) + (t.duration as number)
      duracion = Math.max(duracion, fin)
    }
    duracion = Math.min(Math.max(duracion, 1000) + 400, maxMs)   // 0,4 s de reposo al final para que se lea el cuadro final
    anims.forEach((a) => a.pause())
    const total = Math.ceil((duracion / 1000) * fps)

    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H }, fastStart: 'in-memory' })
    let fallo: Error | null = null
    const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { fallo = e as Error } })
    const nivel = W * H > 1920 * 1088 ? 'avc1.640033' : 'avc1.640028'
    const cfg = { codec: nivel, width: W, height: H, bitrate: 6_000_000, framerate: fps }
    const soporte = await VideoEncoder.isConfigSupported(cfg)
    if (!soporte.supported) throw new Error('Tu navegador no soporta este tamaño de video.')
    enc.configure(cfg)
    for (let i = 0; i < total; i++) {
      const ms = (i / fps) * 1000
      for (const a of anims) a.currentTime = ms
      const lienzo = await pintar(doc, ancho, alto)
      const salida = document.createElement('canvas'); salida.width = W; salida.height = H
      salida.getContext('2d')!.drawImage(lienzo, 0, 0, W, H)
      const cuadro = new VideoFrame(salida, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) })
      enc.encode(cuadro, { keyFrame: i % (fps * 2) === 0 }); cuadro.close()
      if (fallo) throw fallo
      if (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 20))
      opciones.alProgreso?.((i + 1) / total)
    }
    await enc.flush(); muxer.finalize()
    return new Blob([muxer.target.buffer], { type: 'video/mp4' })
  } finally { marco.remove() }
}
