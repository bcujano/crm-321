// Convierte el FBX exportado de Revit (Byron, 2026-10-31: LP-3DView-{3D}.fbx de Le Paysage) en un modelo liviano para la web:
// public/sitio/3d/le-paysage.bin (gzip). Revit no exporta materiales al FBX, pero el nombre de cada familia trae el suyo
// («Basic Wall VIDRIO CLARO», «Floor madera»…): con eso se le da hormigón, vidrio, madera o metal. El mobiliario interior
// (camas, sofás, closets, tomas…) no se ve desde afuera y pesa más de la mitad: se quita.
// Se agrupa por material y por nivel (base, p1…p3, techo) para que la página haga el despiece piso por piso.
// Formato: «LP3D» + u32 largo del encabezado JSON + JSON + por grupo: posiciones Int16 cuantizadas (alineadas a 4) e índices.
// Uso: node scripts/sitio/modelo-3d.mjs <archivo.fbx>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'fflate'
import { MeshoptSimplifier } from 'meshoptimizer'
globalThis.self = globalThis; globalThis.window = globalThis   // FBXLoader espera un navegador; solo usa estas dos referencias
const THREE = await import('three')
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js')
const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js')

const PIE = 0.3048   // Revit exporta en pies
// Material por nombre de familia (minúsculas). El primero que coincide manda; «fuera» no se exporta.
const REGLAS = [
  ['fuera', /bed|sofa|seating|chair|table|vase|bench|ottoman|closet|mueble|armario|toma|interruptor|foco|lighting|duct|handle|furniture|desayunador|tapa_de_granito|door|mass_|aparato|sanitar|inodoro|lavabo|ducha|nevera|cocina/],
  ['luz', /compound_ceiling|floor_luz/],
  ['esmerilado', /esmerilado/],
  ['vidrio', /vidrio|glass/],
  ['madera', /madera|wood/],
  ['corten', /corten|naranja/],
  ['cesped', /cesped/],
  ['negro', /montante|perfileria|black|chs-|shs-|street_light|railing/],
  ['blanco', /blanc|albañil|ceramica|gypsum|genérico|generico/],
  ['hormigon', /./],
]
const materialDe = (n) => REGLAS.find(([, r]) => r.test(n.toLowerCase()))[0]
// Nivel por la altura del centro (pies, niveles de Revit cada 9,2 pies); lo que cruza más de un piso queda en la base.
const parteDe = (b) => {
  const c = (b.min.y + b.max.y) / 2, alto = b.max.y - b.min.y
  if (alto > 12 || c < -4.6) return 'base'
  return c < 4.6 ? 'p1' : c < 13.8 ? 'p2' : c < 23 ? 'p3' : 'techo'
}
// Simplificación (error en pies): las barandas de Revit vienen con miles de triángulos que a esta distancia no se distinguen.
const ERROR = { negro: 0.03, hormigon: 0.01, blanco: 0.01, madera: 0.01, vidrio: 0.005, esmerilado: 0.005, corten: 0.01, cesped: 0.05, luz: 0.01 }

const buf = readFileSync(process.argv[2])
const raiz = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '')
raiz.updateMatrixWorld(true)
const grupos = new Map(), caja = new THREE.Box3(), cajaMuros = new THREE.Box3(), cajaCalle = new THREE.Box3(), cuenta = { fuera: 0 }
raiz.traverse((o) => {
  if (!o.isMesh) return
  const mat = materialDe(o.name)
  const tri = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
  cuenta[mat] = (cuenta[mat] || 0) + tri
  if (mat === 'fuera') return
  const g = new THREE.BufferGeometry().setAttribute('position', o.geometry.attributes.position.clone())
  if (o.geometry.index) g.setIndex(o.geometry.index.clone())
  g.applyMatrix4(o.matrixWorld); g.computeBoundingBox()
  caja.union(g.boundingBox)
  if (/basic_wall|floor_hormig/i.test(o.name)) cajaMuros.union(g.boundingBox)
  if (/street_light/i.test(o.name)) cajaCalle.union(g.boundingBox)
  const clave = parteDe(g.boundingBox) + '|' + mat
  ;(grupos.get(clave) || grupos.set(clave, []).get(clave)).push(g.index ? g.toNonIndexed() : g)
})

await MeshoptSimplifier.ready
// Origen: centro de los muros en planta y la calle (donde se paran los postes de luz) en y = 0. Se gira 180° para que la fachada
// principal (vidrio, celosía y la rampa curva) mire a +z, que es hacia donde está la cámara de la página.
const cx = (cajaMuros.min.x + cajaMuros.max.x) / 2, cz = (cajaMuros.min.z + cajaMuros.max.z) / 2, cy = cajaCalle.min.y
const salida = []
let triTotal = 0
for (const [clave, lista] of grupos) {
  const [parte, mat] = clave.split('|')
  let n = 0; for (const g of lista) n += g.attributes.position.array.length
  const pos = new Float32Array(n); let k = 0
  for (const g of lista) { pos.set(g.attributes.position.array, k); k += g.attributes.position.array.length }
  const sold = mergeVertices(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), 1e-4)
  const p = sold.attributes.position.array
  let idx = new Uint32Array(sold.index.array)
  const [simple] = MeshoptSimplifier.simplify(idx, p, 3, 0, ERROR[mat] ?? 0.01, ['ErrorAbsolute'])
  idx = simple
  // compactMesh renumera los índices ahí mismo y devuelve el mapa viejo → nuevo: se arman los vértices en el orden nuevo
  const [mapa, nv] = MeshoptSimplifier.compactMesh(idx)
  const usados = new Float32Array(nv * 3)
  for (let v = 0; v < mapa.length; v++) { const nuevo = mapa[v]; if (nuevo !== 0xffffffff) for (let j = 0; j < 3; j++) usados[nuevo * 3 + j] = p[v * 3 + j] }
  for (let v = 0; v < nv; v++) { usados[v * 3] = (cx - usados[v * 3]) * PIE; usados[v * 3 + 1] = (usados[v * 3 + 1] - cy) * PIE; usados[v * 3 + 2] = (cz - usados[v * 3 + 2]) * PIE }
  triTotal += idx.length / 3
  salida.push({ parte, mat, pos: usados, idx })
}
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
for (const s of salida) for (let v = 0; v < s.pos.length; v += 3) for (let j = 0; j < 3; j++) { min[j] = Math.min(min[j], s.pos[v + j]); max[j] = Math.max(max[j], s.pos[v + j]) }
const partes = []
const encabezado = { v: 1, fuente: 'Revit · LP-3DView-{3D}.fbx', min, max, grupos: salida.map((s) => ({ parte: s.parte, mat: s.mat, nv: s.pos.length / 3, ni: s.idx.length, i32: s.pos.length / 3 > 65535 })) }
for (const s of salida) {
  const q = new Int16Array(s.pos.length)
  for (let v = 0; v < s.pos.length; v++) { const j = v % 3; q[v] = Math.round(((s.pos[v] - min[j]) / (max[j] - min[j])) * 65535 - 32768) }
  partes.push(new Uint8Array(q.buffer))
  if (q.byteLength % 4) partes.push(new Uint8Array(4 - (q.byteLength % 4)))
  const ix = s.pos.length / 3 > 65535 ? s.idx : Uint16Array.from(s.idx)
  partes.push(new Uint8Array(ix.buffer, ix.byteOffset, ix.byteLength))
  if (ix.byteLength % 4) partes.push(new Uint8Array(4 - (ix.byteLength % 4)))
}
let json = new TextEncoder().encode(JSON.stringify(encabezado))
const relleno = (4 - ((8 + json.length) % 4)) % 4
json = new TextEncoder().encode(JSON.stringify(encabezado) + ' '.repeat(relleno))
const cab = new Uint8Array(8); cab.set(new TextEncoder().encode('LP3D')); new DataView(cab.buffer).setUint32(4, json.length, true)
const total = [cab, json, ...partes].reduce((a, b) => a + b.length, 0)
const todo = new Uint8Array(total); let o = 0
for (const b of [cab, json, ...partes]) { todo.set(b, o); o += b.length }
const gz = gzipSync(todo, { level: 9 })
const dir = new URL('../../public/sitio/3d/', import.meta.url)
mkdirSync(dir, { recursive: true })
writeFileSync(new URL('le-paysage.bin', dir), gz)
console.log('triángulos por material en el FBX:', Object.fromEntries(Object.entries(cuenta).map(([k, v]) => [k, Math.round(v)])))
console.log('grupos', salida.length, '· triángulos exportados', Math.round(triTotal), '· sin comprimir', (total / 1e6).toFixed(2), 'MB · gzip', (gz.length / 1e6).toFixed(2), 'MB')
console.log('caja (m)', min.map((x) => x.toFixed(1)).join(' '), '→', max.map((x) => x.toFixed(1)).join(' '))
console.log(salida.map((s) => `${s.parte}/${s.mat}:${Math.round(s.idx.length / 3)}`).join(' '))
