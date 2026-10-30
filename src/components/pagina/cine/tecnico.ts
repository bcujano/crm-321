// Capa técnica de la escena 3D (doc 35 §31). Byron, 2026-10-30: «quiero que la animación del 3D, desde el iglú hasta el edificio,
// se vea más arquitectónica, técnica… toma los diagramas, las líneas, etc. para agregar a nuestro sitio; mientras avanza también
// avanzan las instalaciones, personas, autos. Que no parezca videojuego, que se vea arquitectónico».
// Encima del objeto, como en una lámina de presentación: llamadas con línea guía y rótulo por cada etapa, cotas del lote, líneas de
// construcción con sus ejes (A, B, C…), las instalaciones que suben piso a piso, gente a escala y autos en alambre, y un cajetín.
// Lo que es 3D (líneas, gente, autos, instalaciones) vive en la escena; los textos y las líneas guía se dibujan en un lienzo 2D
// encima, proyectando los puntos con la misma cámara.
import * as THREE from 'three'
import type { Punto } from './escena'

const TINTA = 'rgba(232,243,255,'
const LIMA_CSS = '#d4ff3a'
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace'

export interface Nota { p: THREE.Vector3; n: string; es: [string, string]; en: [string, string]; dx: number; dy: number }
export interface EstadoTecnico {
  avance: number
  mutacion: number
  /** Por etapa (iglú, choza, casa, edificio): cuánto está presente y cuánto se volvió sólida (0 → 1). */
  etapas: { presencia: number; solido: number }[]
  /** Pisos del edificio ya levantados (0 → total). */
  pisos: number
}

const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Figura humana a escala (como en los planos): trazo blanco sobre transparente. */
function texturaPersona(variante: number) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 160
  const g = c.getContext('2d')!
  g.strokeStyle = 'rgba(232,243,255,0.95)'; g.fillStyle = 'rgba(232,243,255,0.18)'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'
  const paso = variante % 3
  g.beginPath(); g.arc(32, 18, 11, 0, Math.PI * 2); g.fill(); g.stroke()
  g.beginPath(); g.moveTo(32, 30); g.lineTo(32 + (variante % 2 ? 2 : -2), 92); g.stroke()
  g.beginPath(); g.moveTo(32, 42); g.lineTo(14 + paso * 3, 82); g.moveTo(32, 42); g.lineTo(50 - paso * 3, 84); g.stroke()
  g.beginPath(); g.moveTo(32, 92); g.lineTo(20 + paso * 4, 154); g.moveTo(32, 92); g.lineTo(44 - paso * 4, 154); g.stroke()
  if (variante % 4 === 1) { g.strokeRect(46, 70, 12, 16) } // con maletín
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Auto en alambre (volumen de maqueta): carrocería y cabina, solo aristas. */
function geometriaAuto() {
  const cuerpo = new THREE.BoxGeometry(4.3, 0.9, 1.8).translate(0, 0.75, 0)
  const cabina = new THREE.BoxGeometry(2.2, 0.7, 1.6).translate(-0.2, 1.55, 0)
  const ruedas: THREE.BufferGeometry[] = []
  for (const x of [-1.4, 1.4]) for (const z of [-0.9, 0.9]) ruedas.push(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 10).rotateX(Math.PI / 2).translate(x, 0.34, z))
  const aristas = [cuerpo, cabina, ...ruedas].map((g) => new THREE.EdgesGeometry(g, 20))
  const pos: number[] = []
  for (const a of aristas) pos.push(...(a.getAttribute('position').array as Float32Array))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

export class CapaTecnica {
  readonly grupo = new THREE.Group()
  private ctx: CanvasRenderingContext2D | null
  private dpr = 1
  private notas: Nota[][] = []
  private lote: Punto[] = []
  private centro = new THREE.Vector3()
  private altoEdificio = 0
  private totalPisos = 1
  private construccion!: THREE.LineSegments
  private calle!: THREE.Group
  private instalaciones: { linea: THREE.LineSegments; porPiso: number }[] = []
  private gente: { s: THREE.Sprite; r: number; a0: number; v: number; desde: number }[] = []
  private autos: { m: THREE.LineSegments; x0: number; v: number; z: number; desde: number }[] = []
  private estado: EstadoTecnico = { avance: 0, mutacion: 0, etapas: [], pisos: 0 }
  private fuerza = 1
  private objetivoFuerza = 1
  idioma: 'es' | 'en' = 'es'

  constructor(private capa: HTMLCanvasElement | null, private iglu: THREE.Object3D, private liviana: boolean) {
    this.ctx = capa?.getContext('2d') || null
  }

  /** La capa solo se ve en el viaje (los textos de las otras secciones no deben quedar debajo de rótulos). */
  mostrar(f: number) { this.objetivoFuerza = Math.max(0, Math.min(1, f)) }

  /** Arma todo para un lote y su edificio (se llama cada vez que la escena se reconstruye). */
  armar(lote: Punto[], cx: number, cz: number, R: number, notas: Nota[][], planta: Punto[], altoPiso: number, pisos: number) {
    for (const o of [...this.grupo.children]) { this.grupo.remove(o); o.traverse((x) => { (x as THREE.Mesh).geometry?.dispose(); const m = (x as THREE.Mesh).material as THREE.Material | undefined; m?.dispose?.() }) }
    this.instalaciones = []; this.gente = []; this.autos = []
    this.lote = lote; this.centro.set(cx, 0, cz); this.notas = notas
    this.altoEdificio = altoPiso * pisos; this.totalPisos = pisos
    const extension = Math.max(...lote.map((p) => Math.hypot(p.x - cx, p.y - cz))) + 4

    // Líneas de construcción: cada lado del lote se prolonga a los dos lados, y de cada vértice sube una vertical punteada.
    {
      const pos: number[] = []
      for (let i = 0; i < lote.length; i++) {
        const a = lote[i], b = lote[(i + 1) % lote.length]
        const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, e = 14
        pos.push(a.x - ux * e, 0.02, a.y - uy * e, b.x + ux * e, 0.02, b.y + uy * e)
        pos.push(a.x, 0, a.y, a.x, this.altoEdificio + 6, a.y)
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      this.construccion = new THREE.LineSegments(g, new THREE.LineDashedMaterial({ color: 0xbfd6ea, dashSize: 0.9, gapSize: 0.6, transparent: true, opacity: 0, depthWrite: false }))
      this.construccion.computeLineDistances()
      this.grupo.add(this.construccion)
    }

    // Calle con su vereda y la línea central, frente al lote (contexto urbano de los planos).
    {
      this.calle = new THREE.Group()
      const z = cz + extension + 6, largo = 140
      const pos: number[] = [], pos2: number[] = []
      for (const dz of [-4.5, 4.5, -6.5, 6.5]) pos.push(cx - largo / 2, 0.03, z + dz, cx + largo / 2, 0.03, z + dz)
      pos2.push(cx - largo / 2, 0.03, z, cx + largo / 2, 0.03, z)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3))
      const borde = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xbfd6ea, transparent: true, opacity: 0, depthWrite: false }))
      const centro = new THREE.LineSegments(g2, new THREE.LineDashedMaterial({ color: 0xbfd6ea, dashSize: 2.5, gapSize: 2, transparent: true, opacity: 0, depthWrite: false }))
      centro.computeLineDistances()
      this.calle.add(borde, centro)
      this.grupo.add(this.calle)
      // Autos en alambre por los dos carriles, en sentidos opuestos. Entran a medida que avanza el proyecto.
      const ga = geometriaAuto()
      const n = this.liviana ? 3 : 5
      for (let i = 0; i < n; i++) {
        const m = new THREE.LineSegments(ga, new THREE.LineBasicMaterial({ color: 0xe8f3ff, transparent: true, opacity: 0, depthWrite: false }))
        const carril = i % 2 ? -2.2 : 2.2
        m.position.set(cx, 0, z + carril)
        if (i % 2) m.rotation.y = Math.PI
        this.grupo.add(m)
        this.autos.push({ m, x0: (i / n) * largo, v: (i % 2 ? -1 : 1) * (5 + (i % 3) * 1.5), z: z + carril, desde: 0.45 + i * 0.07 })
      }
    }

    // Gente a escala alrededor del lote: aparece de a poco con el avance y camina despacio.
    {
      const n = this.liviana ? 8 : 14
      for (let i = 0; i < n; i++) {
        const m = new THREE.SpriteMaterial({ map: texturaPersona(i), transparent: true, opacity: 0, depthWrite: false })
        const s = new THREE.Sprite(m)
        s.center.set(0.5, 0)
        s.scale.set(0.7, 1.75, 1)
        this.grupo.add(s)
        this.gente.push({ s, r: Math.max(R * 1.25, extension * 0.75) + (i % 4) * 2.2, a0: (i / n) * Math.PI * 2 + (i % 3) * 0.4, v: (i % 2 ? 1 : -1) * (0.012 + (i % 5) * 0.004), desde: 0.2 + (i / n) * 0.65 })
      }
    }

    // Instalaciones del edificio: tres montantes en el núcleo (agua, electricidad, datos) y sus ramales en cada piso.
    // Suben con los pisos: en cada piso levantado se dibuja su tramo.
    {
      const sistemas = [{ color: 0x6fb7ff, dx: -0.6 }, { color: 0xffb347, dx: 0 }, { color: 0xd4ff3a, dx: 0.6 }]
      const esquinas = planta.length ? planta : [{ x: 3, y: 3 }]
      sistemas.forEach((sis, k) => {
        const pos: number[] = []
        for (let p = 0; p < pisos; p++) {
          const y0 = p * altoPiso + 0.2, y1 = (p + 1) * altoPiso + 0.2, yr = (p + 1) * altoPiso - 0.25
          pos.push(sis.dx, y0, 0, sis.dx, y1, 0) // montante
          const e = esquinas[(p + k) % esquinas.length], e2 = esquinas[(p + k + 2) % esquinas.length]
          pos.push(sis.dx, yr, 0, e.x * 0.78, yr, e.y * 0.78, sis.dx, yr, 0, e2.x * 0.78, yr, e2.y * 0.78) // ramales al techo del piso
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setDrawRange(0, 0)
        const linea = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: sis.color, transparent: true, opacity: 0, depthWrite: false, depthTest: false }))
        linea.renderOrder = 5
        this.iglu.add(linea)
        this.instalaciones.push({ linea, porPiso: 6 })
      })
    }
  }

  actualizar(e: EstadoTecnico) {
    this.estado = e
    const sinMut = 1 - suave(0.05, 0.4, e.mutacion)
    const edificio = e.etapas[3] || { presencia: 0, solido: 0 }
    for (const ins of this.instalaciones) {
      ins.linea.geometry.setDrawRange(0, Math.floor(Math.min(this.totalPisos, e.pisos) * ins.porPiso))
      ;(ins.linea.material as THREE.LineBasicMaterial).opacity = edificio.presencia * 0.9 * sinMut
    }
  }

  /** Cada cuadro: mueve gente y autos, y dibuja llamadas, cotas, ejes y cajetín en el lienzo 2D. */
  dibujar(camara: THREE.Camera, t: number, ancho: number, alto: number) {
    // Se enciende y se apaga con suavidad al entrar y salir del viaje.
    this.fuerza += (this.objetivoFuerza - this.fuerza) * 0.12
    const e = this.estado, a = e.avance, sinMut = 1 - suave(0.05, 0.4, e.mutacion), f = this.fuerza * sinMut
    ;(this.construccion.material as THREE.LineDashedMaterial).opacity = suave(0.06, 0.2, a) * 0.35 * f
    for (const o of this.calle.children) ((o as THREE.LineSegments).material as THREE.LineBasicMaterial).opacity = suave(0.3, 0.5, a) * 0.4 * f
    for (const g of this.gente) {
      const ang = g.a0 + t * g.v
      g.s.position.set(this.centro.x + Math.cos(ang) * g.r, 0, this.centro.z + Math.sin(ang) * g.r)
      ;(g.s.material as THREE.SpriteMaterial).opacity = suave(g.desde, g.desde + 0.06, a) * 0.85 * f
    }
    for (const au of this.autos) {
      const largo = 140, x = ((((au.x0 + t * au.v) % largo) + largo) % largo) - largo / 2
      au.m.position.x = this.centro.x + x
      ;(au.m.material as THREE.LineBasicMaterial).opacity = suave(au.desde, au.desde + 0.06, a) * 0.6 * f
    }
    const ctx = this.ctx, c = this.capa
    if (!ctx || !c) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (c.width !== Math.round(ancho * dpr) || c.height !== Math.round(alto * dpr)) { c.width = Math.round(ancho * dpr); c.height = Math.round(alto * dpr); this.dpr = dpr }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    ctx.clearRect(0, 0, ancho, alto)
    if (f < 0.01) return
    const v = new THREE.Vector3()
    const pantalla = (p: THREE.Vector3) => { v.copy(p).project(camara); return v.z < 1 ? { x: (v.x + 1) / 2 * ancho, y: (1 - v.y) / 2 * alto } : null }
    const chico = ancho < 700
    const fuente = (px: number, peso = 400) => `${peso} ${px}px ${MONO}`

    // Cotas del lote: el largo real de cada lado (en metros), mientras la cámara mira el lote desde arriba.
    const fc = suave(0.04, 0.12, a) * (1 - suave(0.32, 0.45, a)) * f
    if (fc > 0.01) {
      ctx.globalAlpha = fc; ctx.strokeStyle = `${TINTA}0.7)`; ctx.fillStyle = `${TINTA}0.9)`; ctx.lineWidth = 1; ctx.font = fuente(chico ? 10 : 11)
      const cx = this.centro.x, cz = this.centro.z
      for (let i = 0; i < this.lote.length; i++) {
        const A = this.lote[i], B = this.lote[(i + 1) % this.lote.length]
        const mx = (A.x + B.x) / 2, mz = (A.y + B.y) / 2, ox = mx - cx, oz = mz - cz, ol = Math.hypot(ox, oz) || 1, sep = 2.2
        const pa = pantalla(new THREE.Vector3(A.x + (ox / ol) * sep, 0, A.y + (oz / ol) * sep)), pb = pantalla(new THREE.Vector3(B.x + (ox / ol) * sep, 0, B.y + (oz / ol) * sep))
        if (!pa || !pb) continue
        const pa0 = { ...pa }, pb0 = { ...pb }
        ctx.beginPath(); ctx.moveTo(pa0.x, pa0.y); ctx.lineTo(pb0.x, pb0.y); ctx.stroke()
        const ang = Math.atan2(pb0.y - pa0.y, pb0.x - pa0.x)
        for (const p of [pa0, pb0]) { ctx.beginPath(); ctx.moveTo(p.x - Math.cos(ang + Math.PI / 4) * 5, p.y - Math.sin(ang + Math.PI / 4) * 5); ctx.lineTo(p.x + Math.cos(ang + Math.PI / 4) * 5, p.y + Math.sin(ang + Math.PI / 4) * 5); ctx.stroke() }
        const largo = Math.hypot(B.x - A.x, B.y - A.y)
        ctx.save(); ctx.translate((pa0.x + pb0.x) / 2, (pa0.y + pb0.y) / 2); let r = ang; if (r > Math.PI / 2 || r < -Math.PI / 2) r += Math.PI; ctx.rotate(r)
        ctx.textAlign = 'center'; ctx.fillText(`${largo.toFixed(2).replace('.', this.idioma === 'es' ? ',' : '.')} m`, 0, -6); ctx.restore()
      }
    }

    // Ejes de la grilla (círculos con letra al final de cada línea de construcción).
    const fe = suave(0.08, 0.2, a) * 0.8 * f
    if (fe > 0.01) {
      ctx.globalAlpha = fe; ctx.strokeStyle = `${TINTA}0.55)`; ctx.fillStyle = `${TINTA}0.8)`; ctx.font = fuente(chico ? 9 : 10, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (let i = 0; i < this.lote.length; i++) {
        const A = this.lote[i], B = this.lote[(i + 1) % this.lote.length], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1
        const p = pantalla(new THREE.Vector3(A.x - (dx / l) * 15.5, 0, A.y - (dy / l) * 15.5))
        if (!p || p.x < 0 || p.y < 0 || p.x > ancho || p.y > alto) continue
        ctx.beginPath(); ctx.arc(p.x, p.y, chico ? 8 : 10, 0, Math.PI * 2); ctx.stroke(); ctx.fillText(String.fromCharCode(65 + i), p.x, p.y + 0.5)
      }
      ctx.textBaseline = 'alphabetic'
    }

    // Llamadas: punto en el objeto, línea guía en diagonal y horizontal, número, título y detalle. Una lista por etapa.
    ctx.lineWidth = 1
    this.notas.forEach((lista, k) => {
      const et = e.etapas[k]
      if (!et) return
      const fn = suave(0.35, 0.9, et.solido) * et.presencia * f
      if (fn < 0.02) return
      lista.forEach((nota, i) => {
        if (chico && i > 1) return
        const w = this.iglu.localToWorld(nota.p.clone())
        const p = pantalla(w)
        if (!p) return
        const [titulo, detalle] = this.idioma === 'es' ? nota.es : nota.en
        ctx.font = fuente(chico ? 10 : 11, 600)
        const largoTexto = Math.max(ctx.measureText(titulo.toUpperCase()).width, ctx.measureText(detalle).width * 0.92)
        // Si el rótulo se saldría de la pantalla, la llamada va al otro lado.
        let lado = nota.dx >= 0 ? 1 : -1
        const dx0 = (chico ? 0.55 : 1) * Math.abs(nota.dx), dy = (chico ? 0.6 : 1) * nota.dy
        if (lado > 0 && p.x + dx0 + largoTexto > ancho - 8) lado = -1
        else if (lado < 0 && p.x - dx0 - largoTexto < 8) lado = 1
        const codo = { x: p.x + lado * dx0, y: p.y + dy }, fin = { x: codo.x + lado * Math.max(chico ? 60 : 110, largoTexto), y: codo.y }
        const aparece = Math.min(1, fn * 1.4 - i * 0.12)
        if (aparece <= 0) return
        ctx.globalAlpha = aparece
        ctx.strokeStyle = `${TINTA}0.75)`; ctx.fillStyle = LIMA_CSS
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(codo.x, codo.y); ctx.lineTo(fin.x, fin.y); ctx.stroke()
        ctx.textAlign = lado > 0 ? 'left' : 'right'
        const tx = lado > 0 ? codo.x + 2 : codo.x - 2
        ctx.fillStyle = LIMA_CSS; ctx.font = fuente(chico ? 9 : 10, 600); ctx.fillText(nota.n, tx, codo.y - (chico ? 20 : 24))
        ctx.fillStyle = `${TINTA}0.95)`; ctx.font = fuente(chico ? 10 : 11, 600); ctx.fillText(titulo.toUpperCase(), tx, codo.y - (chico ? 8 : 10))
        ctx.fillStyle = `${TINTA}0.6)`; ctx.font = fuente(chico ? 9 : 10); ctx.fillText(detalle, tx, codo.y + (chico ? 12 : 15))
      })
    })

    // Cajetín de lámina (abajo a la izquierda en escritorio): proyecto, etapa y escala, como en una presentación de arquitectura.
    if (!chico) {
      const nombres = this.idioma === 'es' ? ['Iglú', 'Choza', 'Casa', 'Edificio'] : ['Igloo', 'Hut', 'House', 'Building']
      let k = 0, m = 0
      e.etapas.slice(0, 4).forEach((x, i) => { if (x.presencia > m) { m = x.presencia; k = i } })
      const fa = suave(0.1, 0.2, a) * f
      if (fa > 0.01 && m > 0.05) {
        const x0 = 28, y0 = alto - 128, w = 250, h = 62
        ctx.globalAlpha = fa * 0.85; ctx.strokeStyle = `${TINTA}0.4)`; ctx.strokeRect(x0, y0, w, h)
        ctx.beginPath(); ctx.moveTo(x0, y0 + 22); ctx.lineTo(x0 + w, y0 + 22); ctx.moveTo(x0 + 168, y0 + 22); ctx.lineTo(x0 + 168, y0 + h); ctx.stroke()
        ctx.textAlign = 'left'; ctx.fillStyle = `${TINTA}0.8)`; ctx.font = fuente(10, 600)
        ctx.fillText(this.idioma === 'es' ? 'DESARROLLO INMOBILIARIO INTELIGENTE' : 'SMART REAL ESTATE DEVELOPMENT', x0 + 8, y0 + 15)
        ctx.fillStyle = `${TINTA}0.55)`; ctx.font = fuente(9)
        ctx.fillText(this.idioma === 'es' ? 'ETAPA' : 'STAGE', x0 + 8, y0 + 36); ctx.fillText(this.idioma === 'es' ? 'LÁMINA' : 'SHEET', x0 + 176, y0 + 36)
        ctx.fillStyle = LIMA_CSS; ctx.font = fuente(13, 600)
        ctx.fillText(`${String(k + 1).padStart(2, '0')} · ${nombres[k].toUpperCase()}`, x0 + 8, y0 + 53)
        ctx.fillStyle = `${TINTA}0.85)`; ctx.fillText(`${String(k + 1).padStart(2, '0')}/04`, x0 + 176, y0 + 53)
      }
    }
    ctx.globalAlpha = 1
  }

  dispose() {
    this.grupo.traverse((x) => { (x as THREE.Mesh).geometry?.dispose(); const m = (x as THREE.Mesh).material as THREE.Material | undefined; m?.dispose?.() })
    for (const i of this.instalaciones) { i.linea.geometry.dispose(); (i.linea.material as THREE.Material).dispose() }
  }
}
