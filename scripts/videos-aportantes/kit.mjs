// Kit de dibujo isométrico para los videos de /aportantes (mismo lenguaje que la portada de la landing: lote, edificio, ciudad,
// Anton, lava, lima, noche, caqui). Todo devuelve SVG en texto: el HTML sale escrito, no armado por script (contrato de HyperFrames).
export const C = { noche: '#07090d', panel: '#0d1117', hielo: '#e8f3ff', lava: '#ff5a00', lava2: '#ff7a00', oro: '#ffc400', lima: '#d4ff3a', caqui: '#e9e7df', caquiLinea: '#cfccbf', tinta: '#15170f', lote: '#bfd49a', loteLado: '#8a9a6a', tierra: '#4a3f33', tierraLado: '#2e271f', cielo: '#8fb8d8' }
export const S = 44, OX = 960, OY = 610
export const P = (x, y, z = 0) => [OX + (x - y) * 0.866 * S, OY + (x + y) * 0.5 * S - z * S]
export const pts = (a) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const f1 = (n) => Number(n).toFixed(1)

/** Cajas que ocupa cada elemento en pantalla (sin cámara): la cámara automática encuadra lo que está a la vista. */
export const BBOX = new Map()
export function marco(id, [x0, y0, x1, y1]) { BBOX.set(id, [x0, y0, x1, y1]); return '' }
/** Caja que une varias. */
export function union(id, ids) { const bs = ids.map((i) => BBOX.get(i)).filter(Boolean); if (bs.length) BBOX.set(id, [Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))]); return '' }
const marcoDe = (id, puntos, pad = 8) => { const xs = puntos.map((p) => p[0]), ys = puntos.map((p) => p[1]); BBOX.set(id, [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad]) }
const esquinas = ({ x0, x1, y0, y1, z0, z1 }) => [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]

/** Caja isométrica (tres caras). */
export function caja(b, { top, izq, der, trazo = C.tinta, ancho = 2, op = 1 } = {}) {
  const { x0, x1, y0, y1, z0, z1 } = b
  return `<g opacity="${op}" stroke="${trazo}" stroke-width="${ancho}" stroke-linejoin="round">
    <polygon points="${pts([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)])}" fill="${izq}"/>
    <polygon points="${pts([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)])}" fill="${der}"/>
    <polygon points="${pts([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)])}" fill="${top}"/></g>`
}
/** Grupo con id, oculto al empezar (lo muestra la línea de tiempo). */
export const g = (id, cuerpo, visible = false) => `<g id="${id}"${visible ? '' : ' opacity="0"'}>${cuerpo}</g>`

/** Losa del lote. `botado`: tierra seca; si no, pasto. */
export function losa(id, { x0 = -4, x1 = 4, y0 = -4, y1 = 4, botado = false, visible = true } = {}) {
  const top = botado ? C.tierra : C.lote, lado = botado ? C.tierraLado : C.loteLado
  marcoDe(id, esquinas({ x0, x1, y0, y1, z0: -0.5, z1: 0 }))
  return g(id, caja({ x0, x1, y0, y1, z0: -0.5, z1: 0 }, { top, izq: lado, der: lado, trazo: botado ? '#6b6258' : C.tinta }), visible)
}
export function maleza(id, puntos, visible = true) {
  return g(id, puntos.map(([x, y], i) => { const [px, py] = P(x, y); return `<path d="M${f1(px)} ${f1(py)} q-4 -18 -10 -30 M${f1(px)} ${f1(py)} q3 -24 4 -38 M${f1(px)} ${f1(py)} q7 -16 14 -27" stroke="#8a9a55" stroke-width="5" stroke-linecap="round" fill="none"/>` }).join(''), visible)
}
export function cerca(id, { x0 = -4, x1 = 4, y0 = -4, y1 = 4 } = {}, visible = true) {
  const lados = [[x0, y0, x0, y1], [x0, y1, x1, y1], [x1, y0, x1, y1], [x0, y0, x1, y0]]
  return g(id, lados.map(([a, b, c, d]) => `<polyline points="${pts([P(a, b, 0), P(a, b, 1), P(c, d, 1), P(c, d, 0)])}" stroke="#8a7f70" stroke-width="3" fill="none" stroke-dasharray="6 9"/>`).join(''), visible)
}
export function arbol(id, x, y, r = 18) {
  const [px, py] = P(x, y)
  marco(id, [px - r, py - 30 - r, px + r, py])
  return g(id, `<path d="M${f1(px)} ${f1(py)} v-16" stroke="${C.tinta}" stroke-width="4"/><circle cx="${f1(px)}" cy="${f1(py - 30)}" r="${r}" fill="#7fb24a" stroke="${C.tinta}" stroke-width="2.5"/>`)
}
/** Edificio: cada piso es un grupo `${id}-p${i}` para subirlo uno por uno. */
export function edificio(id, { cx = 0, cy = 0, ancho = 1.6, pisos = 7, h = 0.9, base = 0.6, luces = [], conTecho = true } = {}) {
  const x0 = cx - ancho, x1 = cx + ancho, y0 = cy - ancho, y1 = cy + ancho
  marcoDe(`${id}-base`, esquinas({ x0: x0 - 0.8, x1: x1 + 0.8, y0: y0 - 0.8, y1: y1 + 0.8, z0: 0, z1: base }))
  for (let i = 0; i < pisos; i++) marcoDe(`${id}-p${i}`, esquinas({ x0: x0 - 0.8, x1: x1 + 0.8, y0: y0 - 0.8, y1: y1 + 0.8, z0: 0, z1: base + (i + 1) * h }))
  marcoDe(`${id}-techo`, esquinas({ x0: x0 - 0.8, x1: x1 + 0.8, y0: y0 - 0.8, y1: y1 + 0.8, z0: 0, z1: base + pisos * h + 0.2 }))
  let out = g(`${id}-base`, caja({ x0: x0 - 0.8, x1: x1 + 0.8, y0: y0 - 0.8, y1: y1 + 0.8, z0: 0, z1: base }, { top: '#fff', izq: '#d9d5c6', der: '#bdb8a6' }))
  for (let i = 0; i < pisos; i++) {
    const z0 = base + i * h
    let ventanas = ''
    for (let w = 0; w < 4; w++) {
      const a = x0 + 0.25 + w * ((ancho * 2 - 0.5) / 4), b = a + ((ancho * 2 - 0.5) / 4) * 0.62
      const ya = y0 + 0.25 + w * ((ancho * 2 - 0.5) / 4), yb = ya + ((ancho * 2 - 0.5) / 4) * 0.62
      const on = luces.includes(i)
      ventanas += `<polygon id="${id}-v${i}-${w}a" points="${pts([P(a, y1, z0 + 0.22), P(b, y1, z0 + 0.22), P(b, y1, z0 + h - 0.2), P(a, y1, z0 + h - 0.2)])}" fill="${on ? C.oro : C.cielo}" stroke="${C.tinta}" stroke-width="1.4"/>`
      ventanas += `<polygon id="${id}-v${i}-${w}b" points="${pts([P(x1, ya, z0 + 0.22), P(x1, yb, z0 + 0.22), P(x1, yb, z0 + h - 0.2), P(x1, ya, z0 + h - 0.2)])}" fill="${on ? C.oro : C.cielo}" stroke="${C.tinta}" stroke-width="1.4"/>`
    }
    out += g(`${id}-p${i}`, caja({ x0, x1, y0, y1, z0, z1: z0 + h }, { top: '#fff', izq: '#f4f1e6', der: '#cfcab6' }) + ventanas)
  }
  if (conTecho) out += g(`${id}-techo`, caja({ x0: x0 - 0.1, x1: x1 + 0.1, y0: y0 - 0.1, y1: y1 + 0.1, z0: base + pisos * h, z1: base + pisos * h + 0.2 }, { top: C.lava, izq: '#cc3c00', der: '#a02f00' }))
  return out
}
export const altoEdificio = ({ pisos = 7, h = 0.9, base = 0.6 } = {}) => base + pisos * h + 0.2
/** Persona simple parada en (x, y). */
export function persona(id, x, y, color = C.lima, { brazos = false, escala = 1.35 } = {}) {
  const [px, py] = P(x, y), k = escala
  marco(id, [px - 40 * k, py - 120 * k, px + 40 * k, py + 8])
  return g(id, `<g transform="translate(${f1(px)} ${f1(py)}) scale(${k})">
    <ellipse cx="0" cy="0" rx="16" ry="7" fill="rgba(0,0,0,.25)"/>
    <path d="M-7 0 L-5 -34 M7 0 L5 -34" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>
    <rect x="-15" y="-80" width="30" height="50" rx="12" fill="${color}" stroke="${C.tinta}" stroke-width="3"/>
    ${brazos ? `<path d="M-14 -70 L-32 -108 M14 -70 L32 -108" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>` : `<path d="M-14 -70 L-20 -38 M14 -70 L20 -38" stroke="${C.tinta}" stroke-width="7" stroke-linecap="round"/>`}
    <circle cx="0" cy="-96" r="15" fill="#e8c4a0" stroke="${C.tinta}" stroke-width="3"/></g>`)
}
export function moneda(id, x, y, r = 22) {
  return g(id, `<ellipse cx="${f1(x)}" cy="${f1(y + 7)}" rx="${r}" ry="${r * 0.5}" fill="#b8860b"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${r}" ry="${r * 0.5}" fill="${C.oro}" stroke="${C.tinta}" stroke-width="2.4"/><text x="${f1(x)}" y="${f1(y + r * 0.22)}" text-anchor="middle" font-size="${f1(r * 0.75)}" font-family="Anton" fill="${C.tinta}">$</text>`)
}
/** Banco o fiduciaria: edificio de columnas con frontón. */
export function columnas(id, x, y, { rotulo = 'FIDUCIARIA', color = '#e8f3ff' } = {}) {
  const base = caja({ x0: x - 1.4, x1: x + 1.4, y0: y - 1.1, y1: y + 1.1, z0: 0, z1: 0.35 }, { top: '#fff', izq: '#d9d5c6', der: '#bdb8a6' })
  let cols = ''
  for (let i = 0; i < 4; i++) { const cx = x - 1.05 + i * 0.7; cols += caja({ x0: cx - 0.14, x1: cx + 0.14, y0: y + 0.75, y1: y + 1.0, z0: 0.35, z1: 2.4 }, { top: '#fff', izq: color, der: '#cfd6de', ancho: 1.6 }) }
  const cuerpo = caja({ x0: x - 1.2, x1: x + 1.2, y0: y - 0.9, y1: y + 0.7, z0: 0.35, z1: 2.4 }, { top: '#fff', izq: '#dfe6ee', der: '#b9c3cf' })
  const techo = caja({ x0: x - 1.5, x1: x + 1.5, y0: y - 1.2, y1: y + 1.2, z0: 2.4, z1: 2.8 }, { top: '#fff', izq: '#dfe6ee', der: '#b9c3cf' })
  const [a1, a2, a3] = [P(x - 1.5, y + 1.2, 2.8), P(x + 1.5, y + 1.2, 2.8), P(x, y + 1.2, 3.7)]
  const fronton = `<polygon points="${pts([a1, a2, a3])}" fill="#fff" stroke="${C.tinta}" stroke-width="2"/>`
  const [tx, ty] = P(x, y + 1.2, 1.4)
  marcoDe(id, [...esquinas({ x0: x - 1.5, x1: x + 1.5, y0: y - 1.2, y1: y + 1.2, z0: 0, z1: 3.7 }), [tx - 90, ty + 130]])
  return g(id, base + cuerpo + cols + techo + fronton + `<text x="${f1(tx)}" y="${f1(ty + 120)}" text-anchor="middle" font-family="Anton" font-size="30" letter-spacing="2" fill="${C.hielo}">${rotulo}</text>`)
}
/** Bóveda de vidrio (el fideicomiso): cubo translúcido con aristas de lava. Sus aristas se dibujan (`${id}-aristas`). */
export function boveda(id, b, rotulo = 'FIDEICOMISO') {
  const { x0, x1, y0, y1, z0, z1 } = b
  const A = (x, y, z) => P(x, y, z)
  const caras = `<polygon points="${pts([A(x0, y0, z1), A(x1, y0, z1), A(x1, y1, z1), A(x0, y1, z1)])}" fill="rgba(255,122,0,.10)"/>
    <polygon points="${pts([A(x0, y1, z0), A(x1, y1, z0), A(x1, y1, z1), A(x0, y1, z1)])}" fill="rgba(255,90,0,.08)"/>
    <polygon points="${pts([A(x1, y0, z0), A(x1, y1, z0), A(x1, y1, z1), A(x1, y0, z1)])}" fill="rgba(255,90,0,.13)"/>`
  const aristas = [[x0, y0, z1, x1, y0, z1], [x1, y0, z1, x1, y1, z1], [x1, y1, z1, x0, y1, z1], [x0, y1, z1, x0, y0, z1], [x0, y1, z0, x1, y1, z0], [x1, y1, z0, x1, y0, z0], [x0, y1, z0, x0, y1, z1], [x1, y1, z0, x1, y1, z1], [x1, y0, z0, x1, y0, z1]]
    .map(([a, b2, c, d, e, f], i) => `<line id="${id}-a${i}" x1="${f1(A(a, b2, c)[0])}" y1="${f1(A(a, b2, c)[1])}" x2="${f1(A(d, e, f)[0])}" y2="${f1(A(d, e, f)[1])}" stroke="${C.lava}" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`).join('')
  const [tx, ty] = A(x1, y1, z1)
  marcoDe(id, [...esquinas(b), [tx + 24 + rotulo.length * 19 + 44, ty - 40]]); BBOX.set(`${id}-caras`, BBOX.get(id)); BBOX.set(`${id}-rotulo`, BBOX.get(id))
  return `<g id="${id}">${g(`${id}-caras`, caras)}${aristas}${g(`${id}-rotulo`, `<rect x="${f1(tx + 24)}" y="${f1(ty - 40)}" width="${rotulo.length * 19 + 44}" height="54" rx="27" fill="${C.noche}" stroke="${C.lava}" stroke-width="3"/><text x="${f1(tx + 46)}" y="${f1(ty - 3)}" font-family="Anton" font-size="32" letter-spacing="2" fill="${C.lava2}">${rotulo}</text>`)}</g>`
}
/** Etiqueta técnica con línea guía (se dibuja). */
export function etiqueta(id, [x, y], dx, dy, texto, color = C.hielo) {
  const ex = x + dx, ey = y + dy, w = texto.length * 18.5 + 44
  const izquierda = dx < 0
  marco(id, [Math.min(x, izquierda ? ex - w : ex) - 8, Math.min(y, ey - 26) - 8, Math.max(x, izquierda ? ex : ex + w) + 8, Math.max(y, ey + 26) + 8])
  return g(id, `<circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="${C.lava}"/>
    <path d="M${f1(x)} ${f1(y)} L${f1(ex)} ${f1(ey)}" stroke="${color}" stroke-width="2.5" fill="none"/>
    <rect x="${f1(izquierda ? ex - w : ex)}" y="${f1(ey - 26)}" width="${w}" height="52" rx="26" fill="${C.noche}" stroke="${color}" stroke-opacity=".5" stroke-width="2"/>
    <text x="${f1(izquierda ? ex - w / 2 : ex + w / 2)}" y="${f1(ey + 10)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="28" letter-spacing="1" fill="${color}">${texto}</text>`)
}
/** Flecha curva que se dibuja (pathLength=1). */
export function flecha(id, [ax, ay], [bx, by], { curva = -120, color = C.lava, grosor = 6 } = {}) {
  const mx = (ax + bx) / 2, my = (ay + by) / 2 + curva
  const ang = Math.atan2(by - my, bx - mx), L = 22
  const p1 = [bx - L * Math.cos(ang - 0.45), by - L * Math.sin(ang - 0.45)], p2 = [bx - L * Math.cos(ang + 0.45), by - L * Math.sin(ang + 0.45)]
  return `<g id="${id}"><path id="${id}-l" d="M${f1(ax)} ${f1(ay)} Q${f1(mx)} ${f1(my)} ${f1(bx)} ${f1(by)}" stroke="${color}" stroke-width="${grosor}" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>${g(`${id}-p`, `<polygon points="${pts([[bx, by], p1, p2])}" fill="${color}"/>`)}</g>`
}
/** Documento plano (escritura, certificado…) con sello opcional, en 2D para leerlo bien. */
export function documento(id, x, y, { titulo = 'ESCRITURA', sello = true, giro = -4, ancho = 260 } = {}) {
  const alto = ancho * 1.3
  marco(id, [x - 20, y - 20, x + ancho + 26, y + alto + 26])
  let lineas = ''
  for (let i = 0; i < 6; i++) lineas += `<rect x="28" y="${86 + i * 34}" width="${ancho - 56 - (i % 3) * 30}" height="9" rx="4" fill="#c9c4b4"/>`
  return g(id, `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${giro})"><rect x="6" y="8" width="${ancho}" height="${alto}" rx="14" fill="rgba(0,0,0,.35)"/><rect width="${ancho}" height="${alto}" rx="14" fill="#fbfaf5" stroke="${C.tinta}" stroke-width="3"/>
    <text x="28" y="56" font-family="Anton" font-size="30" letter-spacing="1" fill="${C.tinta}">${titulo}</text>${lineas}
    ${sello ? `<g id="${id}-sello" opacity="0"><circle cx="${ancho - 62}" cy="${alto - 66}" r="40" fill="none" stroke="${C.lava}" stroke-width="5"/><path d="M${ancho - 80} ${alto - 66} l13 13 l24 -26" stroke="${C.lava}" stroke-width="7" fill="none" stroke-linecap="round"/></g>` : ''}</g>`)
}
/** Curvas de nivel de fondo (como la página de Byron). */
export function topo() {
  let out = ''
  for (let i = 0; i < 14; i++) {
    const r = 80 + i * 70
    out += '<path d="M' + Array.from({ length: 49 }, (_, k) => { const a = (k / 48) * Math.PI * 2; const w = 1 + 0.15 * Math.sin(a * 3 + i * 0.7) + 0.07 * Math.sin(a * 5 - i); return `${(1180 + Math.cos(a) * r * 1.5 * w).toFixed(0)},${(560 + Math.sin(a) * r * w).toFixed(0)}` }).join('L') + `Z" fill="none" stroke="rgba(232,243,255,.06)" stroke-width="${i % 4 === 0 ? 2 : 1.2}"/>`
  }
  return out
}
