// Escena 3D de la página cinematográfica (docs/35 §12): «Del lote al sistema».
// Terreno con curvas de nivel (Lando Norris) · un lote que se dibuja con luz · sobre él se levanta un iglú (igloo.inc):
// primero en alambre, hilada por hilada; después los bloques se vuelven hielo con volumen y textura escarchada; al final se
// enciende por dentro y la luz se escapa por las juntas y por la puerta, latiendo. Cada hilada es un sistema.
// Objeto por defecto (2026-10-27, Byron: «déjalo apagado y probemos otro objeto arquitectónico»): un edificio que se comporta igual
// que el iglú — alambre, después paneles con volumen y textura, se enciende por dentro con la luz por juntas y ventanas, y late.
// El iglú sigue disponible con { objeto: 'iglu' }.
// Todo se controla con un solo número de avance (0 → 1) que pone el scroll; la escena no sabe nada del DOM.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { CapaTecnica, type Nota } from './tecnico'

export interface OpcionesEscena {
  liviana: boolean
  quieta: boolean
  /** Lienzo 2D encima de la escena para la capa técnica (llamadas, cotas, ejes, cajetín). Sin él no hay capa técnica (doc 35 §31). */
  capa?: HTMLCanvasElement | null
}
export type Punto = { x: number; y: number }

const NOCHE = new THREE.Color('#06080c')
const HIELO = new THREE.Color('#dff2ff')
const LUZ = new THREE.Color('#9fd6ff')
const CALIDA = new THREE.Color('#ffc98a')
const LIMA = new THREE.Color('#d4ff3a')
const HILADAS = 8
const LATIDO = 1.7 // segundos de un ciclo del latido
const PUERTA = 1.05 // ángulo hacia donde mira la puerta (la cámara termina de ese lado)

const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const tramo = (x: number) => Math.min(1, Math.max(0, x))

/** Lote de partida: un polígono irregular de ~600 m², como los de Quito. */
export const LOTE_BASE: Punto[] = [{ x: -11, y: -14 }, { x: 12, y: -12.5 }, { x: 13.5, y: 9 }, { x: 4, y: 15 }, { x: -12.5, y: 12 }]

const RUIDO = /* glsl */ `
vec3 h3(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6))); return -1.0 + 2.0*fract(sin(p)*43758.5453); }
float ruido3(vec3 p){ vec3 i=floor(p), f=fract(p); vec3 u=f*f*(3.0-2.0*f);
  return mix(mix(mix(dot(h3(i),f), dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x), mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)), dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)), dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x), mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)), dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
float fbm3(vec3 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*ruido3(p); p*=2.07; a*=0.5; } return v; }`

/* ── Suelo: curvas de nivel en el shader + pulsos que salen del lote + la luz cálida que se derrama del iglú ── */
const sueloVert = /* glsl */ `
varying vec2 vXZ;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vXZ = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`
const sueloFrag = /* glsl */ `
precision highp float;
varying vec2 vXZ;
uniform float uTiempo, uAparece, uPulso, uCalor, uRadio, uPuerta, uEdad, uFuerza;
uniform vec2 uCentro;
uniform vec3 uColor, uLuz, uCalida;

vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1.0 + 2.0*fract(sin(p)*43758.5453); }
float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(dot(h2(i),f), dot(h2(i+vec2(1,0)),f-vec2(1,0)),u.x), mix(dot(h2(i+vec2(0,1)),f-vec2(0,1)), dot(h2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*ruido(p); p*=2.03; a*=0.5; } return v; }
void main(){
  vec2 p = vXZ * 0.012;
  float h = fbm(p + vec2(0.0, uTiempo*0.004)) * 3.2;
  float d = length(vXZ);
  h *= smoothstep(18.0, 60.0, d);
  float k = h * 9.0;
  // max(): donde el terreno es plano fwidth es 0 y la división daría manchas negras.
  float linea = 1.0 - min(abs(fract(k) - 0.5) / max(fwidth(k), 1e-3), 1.0);
  float mayor = 1.0 - min(abs(fract(k/5.0) - 0.5) / max(fwidth(k/5.0), 1e-3), 1.0);
  float plano = 1.0 - smoothstep(18.0, 40.0, d);
  linea *= 1.0 - plano; mayor *= 1.0 - plano;
  // Pulsos: con cada latido sale una onda del iglú (y el eco del segundo golpe) que viaja por las curvas.
  float dc = length(vXZ - uCentro);
  float frente1 = uRadio + uEdad * 38.0, frente2 = uRadio + max(uEdad - 0.3, 0.0) * 38.0;
  float vida = 1.0 - smoothstep(0.0, 2.6, uEdad);
  float anillo = (exp(-pow((dc - frente1) * 0.11, 2.0)) + 0.6 * exp(-pow((dc - frente2) * 0.11, 2.0)) * step(0.3, uEdad)) * vida * uFuerza;
  // Un latido de fondo lento, para que el suelo nunca quede muerto antes de encender.
  float rl = mod(uTiempo * 18.0, 260.0);
  anillo += exp(-pow((d - rl) * 0.09, 2.0)) * uPulso * 0.35;
  float niebla = smoothstep(260.0, 60.0, d);
  vec3 c = uColor * (linea * 0.35 + mayor * 0.55) + uLuz * (linea + mayor) * anillo * 1.8;
  float a = (linea * 0.6 + mayor * 0.9 + anillo * (linea + mayor)) * niebla * uAparece;
  // Charco de luz cálida alrededor de la base y, más largo, frente a la puerta.
  vec2 q = vXZ - uCentro;
  float dq = length(q);
  float frente = max(dot(q / max(dq, 1e-3), vec2(cos(uPuerta), sin(uPuerta))), 0.0);
  float charco = exp(-max(dq - uRadio, 0.0) * (0.35 - 0.25 * pow(frente, 4.0))) * (0.25 + 0.9 * pow(frente, 6.0)) * smoothstep(uRadio * 0.85, uRadio, dq);
  c += uCalida * charco * uCalor * 0.9;
  a = max(a, charco * uCalor * 0.85);
  gl_FragColor = vec4(c, a);
}`

/* ── Red de alambre alrededor (la cúpula de líneas de Igloo) con pulso que la recorre ── */
const redVert = /* glsl */ `
attribute float aD; varying float vD;
void main(){ vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const redFrag = /* glsl */ `
precision highp float; varying float vD;
uniform float uTiempo, uOpacidad; uniform vec3 uColor;
void main(){
  float r = mod(uTiempo * 14.0, 120.0);
  float pulso = exp(-pow((vD - r) * 0.12, 2.0));
  gl_FragColor = vec4(uColor * (0.35 + pulso * 2.4), (0.18 + pulso * 0.9) * uOpacidad);
}`

/* ── Bloques de hielo: luz de luna fría, escarcha, borde (fresnel), luz interior que atraviesa el hielo y juntas encendidas ── */
const bloqueVert = /* glsl */ `
attribute float aBorde; attribute float aJunta;
varying vec3 vN; varying vec3 vP; varying float vBorde; varying float vJunta;
void main(){
  vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vBorde = aBorde; vJunta = aJunta;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const bloqueFrag = /* glsl */ `
precision highp float;
varying vec3 vN; varying vec3 vP; varying float vBorde; varying float vJunta;
uniform float uLuz, uSolido, uTiempo, uDestaque, uPulsoY, uLatido, uRelieve, uCursorF;
uniform vec3 uBaseA, uBaseB, uCursor;
uniform vec3 uFrio, uCalido, uLima;
${RUIDO}
void main(){
  vec3 V = normalize(cameraPosition - vP);
  vec3 L = normalize(vec3(-0.5, 0.8, -0.35));
  float escarcha = fbm3(vP * 1.4) * 0.5 + 0.5;
  float grano = fbm3(vP * 9.0) * 0.5 + 0.5;
  // Relieve de nieve compactada: la normal se mueve con el ruido para que la luz marque la textura.
  vec3 rel = vec3(fbm3(vP * 3.1 + 7.0), fbm3(vP * 3.1 + 19.0), fbm3(vP * 3.1 + 31.0));
  // aJunta: 0 = bloque o panel macizo · 1 = vidrio / cara de junta · 2 = vegetación (jardín vertical, jardinera, enredadera).
  float verde = step(1.5, vJunta);
  float vidrio = step(0.5, vJunta) * (1.0 - verde);
  vec3 N = normalize(normalize(vN) + rel * mix(uRelieve * (1.0 - vidrio), 0.7, verde));
  // Nieve/hielo: blanco azulado, con sombra fría y luna desde arriba.
  vec3 base = mix(uBaseA, uBaseB, escarcha * 0.6 + grano * 0.4);
  float dif = 0.55 + 0.45 * max(dot(N, L), 0.0);
  float esp = pow(max(dot(reflect(-L, N), V), 0.0), 32.0) * (0.2 + grano * 0.6);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 c = base * dif * 0.85 + uFrio * (esp * 0.5 + fres * 0.25);
  // Luz de adentro que atraviesa la nieve (tibia y suave) y que late.
  float latido = 1.0 + uLatido * 0.9;
  c += uCalido * uLuz * (0.03 + 0.1 * (1.0 - escarcha)) * latido;
  // Juntas: las caras de corte y un filo muy fino de cada bloque brillan con la luz que se escapa.
  float filo = 1.0 - smoothstep(0.0, 0.06, vBorde);
  float junta = max(vidrio, filo * 0.35);
  // Vidrio: oscuro y con reflejo cuando está apagado; encendido, cada ventana con su propia intensidad (cuartos distintos).
  float cuarto = 0.45 + 0.55 * step(0.3, fbm3(floor(vP * vec3(0.55, 0.32, 0.55)) * 1.7) * 0.5 + 0.5);
  vec3 cristal = vec3(0.05, 0.07, 0.09) + uFrio * (fres * 0.35 + esp * 0.6);
  c = mix(c, cristal, vidrio);
  c = mix(c, uCalido * (0.55 + 0.35 * cuarto) * latido, vidrio * uLuz * 0.85);
  c = mix(c, uCalido * 0.9 * latido, filo * (1.0 - vidrio) * uLuz * 0.25);
  // Vegetación: hojas con ruido fino, luz de luna y un borde tibio cuando el edificio está encendido.
  float hoja = fbm3(vP * 6.0) * 0.5 + 0.5, punto = fbm3(vP * 19.0) * 0.5 + 0.5;
  vec3 verdeC = mix(vec3(0.07, 0.16, 0.06), vec3(0.38, 0.56, 0.2), hoja * 0.65 + punto * 0.35);
  verdeC *= 0.45 + 0.55 * max(dot(N, L), 0.0);
  verdeC += uCalido * uLuz * 0.05 * fres;
  c = mix(c, verdeC, verde);
  junta *= 1.0 - verde;
  // Rebote tibio: la luz que sale por la puerta y las juntas calienta la nieve de afuera, sobre todo abajo.
  c += uCalido * uLuz * 0.12 * (1.0 - smoothstep(0.0, 6.0, vP.y));
  // Pulso que sube por las juntas.
  float banda = exp(-pow((vP.y - uPulsoY) * 1.1, 2.0)) * junta;
  c += mix(uFrio, uCalido * 1.4, uLuz) * banda * (0.8 + uLatido) * uSolido;
  c = mix(c, c * 0.55 + uLima * (junta * 1.6 + 0.12), uDestaque);
  // Cursor: donde apuntas, el objeto responde: un halo y ondas que corren por las juntas y los vidrios.
  float dc = distance(vP, uCursor);
  float halo = exp(-dc * dc * 0.06) * uCursorF;
  float ondas = (0.5 + 0.5 * sin(dc * 1.7 - uTiempo * 5.0)) * exp(-dc * 0.22) * uCursorF;
  c += mix(uFrio, uCalido, uLuz) * (halo * 0.22 * (1.0 - verde) + ondas * 0.35 * junta);
  gl_FragColor = vec4(c, uSolido);
}`

/* ── Aura: una cáscara de luz que sale del iglú con cada latido (brillo solo en el borde, como una onda en el aire) ── */
const auraVert = /* glsl */ `
varying vec3 vN; varying vec3 vP;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`
const auraFrag = /* glsl */ `
precision highp float; varying vec3 vN; varying vec3 vP;
uniform float uFuerza; uniform vec3 uColor;
void main(){
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 4.0);
  gl_FragColor = vec4(uColor * fres * uFuerza, 1.0);
}`

/* ── Retrato de partículas (el final «Lando Norris»): miles de puntos que vienen de la universidad y forman la foto ── */
const retratoVert = /* glsl */ `
attribute vec3 aOrigen; attribute vec3 aColor; attribute float aAzar;
uniform float uMezcla, uTiempo, uLatido, uTam, uCursorF; uniform vec2 uCursor;
varying vec3 vColor; varying float vVida;
void main(){
  // Cada punto sale a su tiempo (aAzar) y llega con una curva suave; mientras viaja, flota.
  float t = clamp(uMezcla * 1.5 - aAzar * 0.5, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 deriva = vec3(sin(uTiempo * 0.7 + aAzar * 40.0), cos(uTiempo * 0.5 + aAzar * 23.0), sin(uTiempo * 0.6 + aAzar * 31.0));
  vec3 p = mix(aOrigen, position, t) + deriva * mix(1.6, 0.06, t);
  // El latido también llega al retrato: respira hacia adelante.
  p.z += uLatido * 0.35 * (0.5 + aAzar);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // Imán: el cursor aparta los puntos a su alrededor y vuelven solos.
  vec2 ndc = gl_Position.xy / gl_Position.w;
  vec2 d = ndc - uCursor;
  float l = length(d);
  gl_Position.xy += normalize(d + 1e-5) * max(0.0, 0.16 - l) * 0.9 * gl_Position.w * uCursorF;
  gl_PointSize = uTam * (0.75 + aAzar * 0.6) / -mv.z;
  vColor = aColor * (0.9 + uLatido * 0.25);
  vVida = t;
}`
const retratoFrag = /* glsl */ `
precision highp float;
uniform float uMezcla; uniform vec3 uLima;
varying vec3 vColor; varying float vVida;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float borde = smoothstep(0.5, 0.15, r);
  // En viaje son chispas lima; al llegar toman el color de la foto.
  vec3 col = mix(uLima * 1.4, vColor, smoothstep(0.55, 1.0, vVida));
  gl_FragColor = vec4(col, borde * clamp(uMezcla * 2.0, 0.0, 1.0));
}`

interface Hilada { grupo: THREE.Group; hielo: THREE.ShaderMaterial; alambre: THREE.LineBasicMaterial; alambreBase: number }

/** Azar con semilla: el iglú sale igual cada vez que se abre la página. */
function azar(semilla: number) {
  let a = semilla >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Ruido suave 3D (valor interpolado) para abollar la nieve. Devuelve −1…1. */
function ruido3(x: number, y: number, z: number) {
  const h = (i: number, j: number, k: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1 }
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w)
}

/**
 * Geometría de una hilada: bloques de nieve con espesor, separados por juntas, en una sola malla. Nada es recto:
 * cada bloque tiene su ancho, su junta y su bulto; la cara de afuera es una almohada (bordes redondeados hacia la junta)
 * y toda la cáscara está abollada con ruido, como nieve cortada a mano.
 */
function geometriaHilada(R: number, espesor: number, ph0: number, ph1: number, n: number, giro: number, puerta: boolean, semilla: number) {
  const pos: number[] = [], nor: number[] = [], borde: number[] = [], junta: number[] = [], idx: number[] = []
  const rnd = azar(semilla)
  const dPh = ph1 - ph0
  const tope = ph1 >= Math.PI / 2 - 1e-3
  const gapBase = n > 1 ? 0.03 * Math.max(0.5, 1 - ph0) : 0
  // Abolladura de la cáscara: igual adentro y afuera para que el espesor se mantenga.
  const abollar = (r: number, t: number, p: number) => {
    const x = Math.cos(p) * Math.cos(t), y = Math.sin(p), z = Math.cos(p) * Math.sin(t)
    const k = 1 + 0.035 * ruido3(x * 2.3 + 5, y * 2.3, z * 2.3) + 0.012 * ruido3(x * 7 + 1, y * 7, z * 7)
    return [r * k * x, r * k * y, r * k * z]
  }
  const cara = (P: (a: number, b: number) => number[], afuera: (a: number, b: number) => number[], na: number, nb: number, esJunta: boolean, B: (a: number, b: number) => number) => {
    const base = pos.length / 3, e = 1e-3
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
      const a = i / na, b = j / nb
      const p = P(a, b)
      // Normal por diferencias: así la luz sigue las almohadas y las abolladuras. Se orienta hacia «afuera» de la cara.
      const pa = P(Math.min(1, a + e), b), pa2 = P(Math.max(0, a - e), b), pb = P(a, Math.min(1, b + e)), pb2 = P(a, Math.max(0, b - e))
      const u = [pa[0] - pa2[0], pa[1] - pa2[1], pa[2] - pa2[2]], v = [pb[0] - pb2[0], pb[1] - pb2[1], pb[2] - pb2[2]]
      let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]
      const o = afuera(a, b), lg = Math.hypot(nx, ny, nz) || 1
      if (nx * o[0] + ny * o[1] + nz * o[2] < 0) { nx = -nx; ny = -ny; nz = -nz }
      pos.push(p[0], p[1], p[2]); nor.push(nx / lg, ny / lg, nz / lg)
      borde.push(B(a, b)); junta.push(esJunta ? 1 : 0)
    }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      const q = base + j * (na + 1) + i
      idx.push(q, q + na + 1, q + 1, q + 1, q + na + 1, q + na + 2)
    }
  }
  // Límites entre bloques corridos al azar (compartidos con el vecino, así ninguna junta se cruza).
  const cortes = Array.from({ length: n }, (_, k) => giro + ((k + (n > 1 ? (rnd() - 0.5) * 0.36 : 0)) / n) * Math.PI * 2)
  cortes.push(cortes[0] + Math.PI * 2)
  for (let b = 0; b < n; b++) {
    const gap = gapBase * (0.6 + rnd() * 1.0)
    const t0 = cortes[b] + gap / 2, t1 = cortes[b + 1] - gap / 2
    const tm = (t0 + t1) / 2
    const alto = rnd(), bulto = 0.3 + rnd() * 0.35, sale = (rnd() - 0.5) * 0.04 * R
    // La puerta: en las hiladas de abajo se quitan los bloques que miran hacia ella.
    if (puerta && Math.abs(Math.atan2(Math.sin(tm - PUERTA), Math.cos(tm - PUERTA))) < 0.36) continue
    const p0 = ph0 + 0.006 + rnd() * 0.07 * dPh, p1 = tope ? Math.PI / 2 : ph1 - 0.006 - alto * 0.1 * dPh
    const T = (a: number) => lerp(t0, t1, a), Pp = (bb: number) => lerp(p0, p1, bb)
    const Re = R + sale, ri = R - espesor, bev = espesor * bulto
    const w = (t1 - t0) * R * Math.cos((p0 + p1) / 2), h = (p1 - p0) * R
    const bordeDe = (a: number, bb: number) => tope ? Math.min(1, bb * 2.2) : Math.min(1, Math.min(Math.min(a, 1 - a) * w, Math.min(bb, 1 - bb) * h) / (0.5 * Math.min(w, h)))
    // Almohada: hacia la junta la cara se hunde (bordes redondeados).
    const rAfuera = (a: number, bb: number) => Re - bev * Math.pow(1 - Math.min(1, bordeDe(a, bb) / 0.7), 2)
    const radial = (a: number, bb: number) => { const t = T(a), p = Pp(bb); return [Math.cos(p) * Math.cos(t), Math.sin(p), Math.cos(p) * Math.sin(t)] }
    const dentro = (a: number, bb: number) => radial(a, bb).map((x) => -x)
    const tanP = (a: number, sg: number) => { const t = T(a), p = sg < 0 ? p0 : p1; return [-Math.sin(p) * Math.cos(t) * sg, Math.cos(p) * sg, -Math.sin(p) * Math.sin(t) * sg] }
    const tanT = (t: number, sg: number) => [-Math.sin(t) * sg, 0, Math.cos(t) * sg]
    const cero = () => 0
    cara((a, bb) => abollar(rAfuera(a, bb), T(a), Pp(bb)), radial, 10, 6, false, bordeDe) // cara de afuera (la que se ve)
    cara((a, bb) => abollar(ri, T(a), Pp(bb)), dentro, 5, 3, false, () => 1) // cara de adentro
    const junto = (rr: number, a: number, bb: number) => lerp(ri, rAfuera(a, bb), rr)
    cara((a, rr) => abollar(junto(rr, a, 0), T(a), p0), (a) => tanP(a, -1), 10, 2, true, cero) // juntas
    if (!tope) cara((a, rr) => abollar(junto(rr, a, 1), T(a), p1), (a) => tanP(a, 1), 10, 2, true, cero)
    if (n > 1) {
      cara((bb, rr) => abollar(junto(rr, 0, bb), t0, Pp(bb)), () => tanT(t0, -1), 6, 2, true, cero)
      cara((bb, rr) => abollar(junto(rr, 1, bb), t1, Pp(bb)), () => tanT(t1, 1), 6, 2, true, cero)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('aBorde', new THREE.Float32BufferAttribute(borde, 1))
  g.setAttribute('aJunta', new THREE.Float32BufferAttribute(junta, 1))
  g.setIndex(idx)
  return g
}

const PISOS_EDIFICIO = 12
const ALTO_PISO = 3.2

/** Agrega los atributos del shader a cualquier geometría (aBorde fijo) y la deja lista para unir. */
function conAtributos(g: THREE.BufferGeometry, junta: number, borde: number, m?: THREE.Matrix4) {
  const n = g.getAttribute('position').count
  g.setAttribute('aBorde', new THREE.BufferAttribute(new Float32Array(n).fill(borde), 1))
  g.setAttribute('aJunta', new THREE.BufferAttribute(new Float32Array(n).fill(junta), 1))
  if (g.getAttribute('uv')) g.deleteAttribute('uv')
  if (m) g.applyMatrix4(m)
  return g.index ? g.toNonIndexed() : g
}
const VACIO = [5, 6] // pisos con el vacío que atraviesa el edificio (doble altura con un árbol adentro)
const pseudo = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) }

/** Una caja con los atributos del shader: aBorde (0 en el filo de cada cara, 1 al centro) y aJunta. */
function caja(ancho: number, alto: number, fondo: number, junta: number, m: THREE.Matrix4) {
  const g = new THREE.BoxGeometry(ancho, alto, fondo, 3, 2, 1)
  const uv = g.getAttribute('uv') as THREE.BufferAttribute
  const borde = new Float32Array(uv.count), j = new Float32Array(uv.count).fill(junta)
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); borde[i] = Math.min(u, 1 - u, v, 1 - v) * 2 }
  g.setAttribute('aBorde', new THREE.BufferAttribute(borde, 1))
  g.setAttribute('aJunta', new THREE.BufferAttribute(j, 1))
  g.deleteAttribute('uv')
  g.applyMatrix4(m)
  return g
}

/**
 * Un piso del edificio: losa + paneles de fachada por cada lado de la planta, separados por juntas. Algunos paneles son
 * ventanas (vidrio hundido que se enciende con la luz de adentro). En planta baja, el lado que mira a la cámara es vidrio (el lobby).
 * Cada panel tiene su ancho y sobresale un poco distinto: la fachada no queda recta como de juego.
 */
function geometriaPiso(planta: Punto[], piso: number, bajo: boolean, semilla: number, total: number) {
  const rnd = azar(semilla)
  const z0 = piso * ALTO_PISO
  const partes: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), arriba = new THREE.Vector3(0, 1, 0)
  // Losa: la planta un poco más grande que la fachada, con su canto visible.
  const forma = new THREE.Shape(planta.map((p) => new THREE.Vector2(p.x * 1.04, -p.y * 1.04)))
  const losa = new THREE.ExtrudeGeometry(forma, { depth: 0.32, bevelEnabled: false })
  losa.rotateX(-Math.PI / 2); losa.translate(0, z0, 0)
  const n = losa.getAttribute('position').count
  losa.setAttribute('aBorde', new THREE.BufferAttribute(new Float32Array(n).fill(0.04), 1))
  losa.setAttribute('aJunta', new THREE.BufferAttribute(new Float32Array(n).fill(0), 1))
  losa.deleteAttribute('uv')
  partes.push(losa.toNonIndexed())
  const cx = planta.reduce((s, p) => s + p.x, 0) / planta.length, cy = planta.reduce((s, p) => s + p.y, 0) / planta.length
  for (let i = 0; i < planta.length; i++) {
    const a = planta[i], b = planta[(i + 1) % planta.length]
    const largo = Math.hypot(b.x - a.x, b.y - a.y), ang = -Math.atan2(b.y - a.y, b.x - a.x)
    const nx = -(b.y - a.y) / largo, ny = (b.x - a.x) / largo
    const afuera = (a.x + b.x) / 2 - cx, afueraY = (a.y + b.y) / 2 - cy
    const sg = nx * afuera + ny * afueraY > 0 ? 1 : -1
    const frente = sg * (nx + ny) > 0
    const lobby = bajo && frente && i % 2 === 0
    const vacio = VACIO.includes(piso)
    let t = 0.4
    while (t < largo - 0.4) {
      const w = Math.min(largo - 0.4 - t, 1.6 + rnd() * 1.6)
      const medio = (t + w / 2) / largo
      // El vacío: en los pisos del vacío, el tercio central de cada fachada queda abierto (se ve a través del edificio).
      if (vacio && medio > 0.3 && medio < 0.7) { t += w; continue }
      // Jardín vertical: franjas que se repiten piso a piso en el mismo lugar de la fachada.
      const jardin = !bajo && pseudo(i, Math.round(medio * 7)) < 0.2
      const ventana = !jardin && (lobby || rnd() < 0.4)
      const sale = ventana ? -0.12 : jardin ? 0.14 : (rnd() - 0.5) * 0.08
      const centro = { x: a.x + ((b.x - a.x) * (t + w / 2)) / largo + nx * sg * sale, y: a.y + ((b.y - a.y) * (t + w / 2)) / largo + ny * sg * sale }
      q.setFromAxisAngle(arriba, ang)
      const altoPanel = ALTO_PISO - 0.32 - 0.12
      m.compose(new THREE.Vector3(centro.x, z0 + 0.32 + altoPanel / 2 + 0.06, centro.y), q, new THREE.Vector3(1, 1, 1))
      // Ventana: vidrio delgado (junta = 1). Jardín: manto verde con volumen (junta = 2). Panel: macizo con su textura.
      partes.push(caja(w - 0.14, altoPanel, ventana ? 0.06 : jardin ? 0.6 : 0.34, ventana ? 1 : jardin ? 2 : 0, m).toNonIndexed())
      // Jardineras con plantas que cuelgan: cada tres pisos, en las fachadas que miran a la cámara.
      if (frente && piso % 3 === 1 && piso < total - 1 && !jardin && rnd() < 0.7) {
        const fuera = 0.55
        const base = new THREE.Vector3(centro.x + nx * sg * fuera, z0 + 0.32, centro.y + ny * sg * fuera)
        m.compose(base.clone().add(new THREE.Vector3(0, 0.25, 0)), q, new THREE.Vector3(1, 1, 1))
        partes.push(caja(w - 0.3, 0.5, 0.7, 0, m).toNonIndexed())
        m.compose(base.clone().add(new THREE.Vector3(0, 0.62, 0)), q, new THREE.Vector3(1, 1, 1))
        partes.push(conAtributos(new THREE.BoxGeometry(w - 0.4, 0.35, 0.62, 3, 1, 1), 2, 0.5, m))
        const lianas = 3 + Math.floor(rnd() * 4)
        for (let k = 0; k < lianas; k++) {
          const largoL = 0.8 + rnd() * 2.2, off = (k / (lianas - 1 || 1) - 0.5) * (w - 0.6)
          const p = base.clone().add(new THREE.Vector3(Math.cos(ang) * off, -largoL / 2, -Math.sin(ang) * off))
          m.compose(p, q, new THREE.Vector3(1, 1, 1))
          partes.push(conAtributos(new THREE.BoxGeometry(0.12 + rnd() * 0.1, largoL, 0.12, 1, 3, 1), 2, 0.5, m))
        }
      }
      t += w
    }
  }
  // En el vacío: un árbol adentro, a doble altura, que se ve desde afuera.
  if (piso === VACIO[0]) {
    m.compose(new THREE.Vector3(cx, z0 + 0.32 + 1.4, cy), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))
    partes.push(conAtributos(new THREE.CylinderGeometry(0.12, 0.18, 2.8, 6), 0, 0.5, m))
    for (const [dx, dy, dz, rr] of [[0, 3.6, 0, 1.6], [0.9, 3.1, 0.4, 1.1], [-0.8, 3.2, -0.5, 1.2], [0.2, 4.4, -0.3, 1.0]]) {
      m.compose(new THREE.Vector3(cx + dx, z0 + 0.32 + dy, cy + dz), new THREE.Quaternion(), new THREE.Vector3(1, 0.85, 1))
      partes.push(conAtributos(new THREE.IcosahedronGeometry(rr, 1), 2, 0.5, m))
    }
  }
  // Remate: arbustos en la azotea.
  if (piso === total - 1) {
    for (let k = 0; k < 5; k++) {
      m.compose(new THREE.Vector3(cx + (rnd() - 0.5) * 4, z0 + ALTO_PISO + 0.4, cy + (rnd() - 0.5) * 4), new THREE.Quaternion(), new THREE.Vector3(1, 0.7, 1))
      partes.push(conAtributos(new THREE.IcosahedronGeometry(0.6 + rnd() * 0.5, 1), 2, 0.5, m))
    }
  }
  return mergeGeometries(partes) as THREE.BufferGeometry
}

/** Una etapa de la evolución (iglú → choza → casa → edificio), con sus filas y su ventana en el avance del scroll. */
interface Etapa {
  hiladas: Hilada[]
  nucleo: THREE.Mesh
  altura: number
  // Ventanas del avance (0 → 1): crece en alambre · se vuelve sólido · se enciende · se disuelve (si no es la última).
  crece: [number, number]; solido: [number, number]; luz: [number, number]; sale?: [number, number]
  /** La universidad vive en el eje de la mutación (0 → 2), no en el del viaje. */
  eje?: 'mutacion'
  /** El edificio se va cuando llega la universidad (ventana en el eje de la mutación). */
  saleMut?: [number, number]
  presencia: number
}

/**
 * Universidad (iAcademy): escalinata, pórtico de columnas, frontón, alas con ventanas en arco, tambor y cúpula.
 * Mira hacia donde termina la cámara del viaje. Devuelve una geometría por fila (crecen de abajo hacia arriba).
 */
const ANG_CAMARA = 0.6 + (PUERTA - 0.6) * 0.85
function geometriaUniversidad(R: number) {
  const W = Math.min(22, Math.max(11, R * 1.7)), D = W * 0.45, H = W * 0.36
  const giro = new THREE.Matrix4().makeRotationY(Math.PI / 2 - ANG_CAMARA)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), uno = new THREE.Vector3(1, 1, 1)
  const en = (x: number, y: number, z: number) => m.compose(new THREE.Vector3(x, y, z), q, uno)
  const filas: { g: THREE.BufferGeometry; mat: 'piedra' | 'cobre' }[] = []
  const unir = (partes: THREE.BufferGeometry[], mat: 'piedra' | 'cobre') => { const g = mergeGeometries(partes) as THREE.BufferGeometry; g.applyMatrix4(giro); filas.push({ g, mat }) }
  // 1 · Escalinata y dos árboles a los lados.
  const gradas: THREE.BufferGeometry[] = []
  for (let i = 0; i < 3; i++) gradas.push(caja(W + 4 - i * 1.2, 0.4, D + 7 - i * 1.2, 0, en(0, 0.2 + i * 0.4, 0.8)).toNonIndexed())
  for (const x of [-(W / 2 + 3.2), W / 2 + 3.2]) {
    gradas.push(conAtributos(new THREE.CylinderGeometry(0.15, 0.22, 2.6, 6), 0, 0.5, en(x, 1.3, D / 2 + 2)))
    for (const [dx, dy, rr] of [[0, 3.2, 1.5], [0.7, 2.7, 1.0], [-0.6, 2.9, 1.1]]) gradas.push(conAtributos(new THREE.IcosahedronGeometry(rr, 1), 2, 0.5, en(x + dx, dy, D / 2 + 2)))
  }
  unir(gradas, 'piedra')
  const y0 = 1.2
  // 2 · Pórtico: ocho columnas con basa y capitel, delante de la nave.
  const cols: THREE.BufferGeometry[] = [], nCol = 8, zCol = D / 2 + 1.8
  for (let i = 0; i < nCol; i++) {
    const x = -W / 2 + 0.9 + (i * (W - 1.8)) / (nCol - 1)
    cols.push(caja(1.3, 0.35, 1.3, 0, en(x, y0 + 0.17, zCol)).toNonIndexed())
    cols.push(conAtributos(new THREE.CylinderGeometry(0.42, 0.5, H - 0.7, 18, 1), 0, 0.5, en(x, y0 + 0.35 + (H - 0.7) / 2, zCol)))
    cols.push(caja(1.25, 0.35, 1.25, 0, en(x, y0 + H - 0.17, zCol)).toNonIndexed())
  }
  unir(cols, 'piedra')
  // 3 · Nave y alas, con la puerta y ventanas en arco de vidrio (se encienden).
  const nave: THREE.BufferGeometry[] = []
  nave.push(caja(W * 0.82, H, D, 0, en(0, y0 + H / 2, 0)).toNonIndexed())
  nave.push(caja(2.4, 3.6, 0.12, 1, en(0, y0 + 1.8, D / 2 + 0.05)).toNonIndexed())
  const anchoAla = W * 0.42
  for (const lado of [-1, 1]) {
    const xa = lado * (W * 0.41 + anchoAla / 2)
    nave.push(caja(anchoAla, H * 0.78, D * 0.85, 0, en(xa, y0 + (H * 0.78) / 2, -D * 0.05)).toNonIndexed())
    for (let k = 0; k < 4; k++) for (let fila = 0; fila < 2; fila++) {
      const xv = xa + (k - 1.5) * (anchoAla / 4.4), yv = y0 + 1.6 + fila * (H * 0.36)
      nave.push(caja(0.9, 1.9, 0.1, 1, en(xv, yv, D * 0.375 + 0.03)).toNonIndexed())
      const arco = new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12, 1, false, 0, Math.PI); arco.rotateX(Math.PI / 2); arco.rotateZ(Math.PI / 2)
      nave.push(conAtributos(arco, 1, 0.5, en(xv, yv + 0.95, D * 0.375 + 0.03)))
    }
  }
  unir(nave, 'piedra')
  // 4 · Entablamento y frontón triangular sobre el pórtico.
  const fronton: THREE.BufferGeometry[] = []
  fronton.push(caja(W + 0.8, 1.2, D + 4.2, 0, en(0, y0 + H + 0.6, 0.9)).toNonIndexed())
  const tri = new THREE.Shape([new THREE.Vector2(-(W + 0.8) / 2, 0), new THREE.Vector2((W + 0.8) / 2, 0), new THREE.Vector2(0, W * 0.17)])
  const pr = new THREE.ExtrudeGeometry(tri, { depth: D + 4.2, bevelEnabled: false }); pr.translate(0, 0, -(D + 4.2) / 2)
  fronton.push(conAtributos(pr, 0, 0.5, en(0, y0 + H + 1.2, 0.9)))
  unir(fronton, 'piedra')
  // 5 · Tambor con ventanas verticales alrededor.
  const rD = W * 0.19, yT = y0 + H + 1.2 + W * 0.17 * 0.55
  const tambor: THREE.BufferGeometry[] = [conAtributos(new THREE.CylinderGeometry(rD, rD, 2.6, 32, 1), 0, 0.5, en(0, yT + 1.3, -D * 0.1))]
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2)
    tambor.push(caja(0.45, 1.6, 0.08, 1, en(Math.cos(a) * (rD + 0.02), yT + 1.3, -D * 0.1 + Math.sin(a) * (rD + 0.02))).toNonIndexed())
  }
  q.identity()
  unir(tambor, 'piedra')
  // 6 · Cúpula de cobre con linterna de vidrio encendida.
  const cupula: THREE.BufferGeometry[] = [conAtributos(new THREE.SphereGeometry(rD * 1.04, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.5, en(0, yT + 2.6, -D * 0.1))]
  cupula.push(conAtributos(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 12), 1, 0.5, en(0, yT + 2.6 + rD * 1.04 + 0.6, -D * 0.1)))
  cupula.push(conAtributos(new THREE.ConeGeometry(0.85, 1.2, 12), 0, 0.5, en(0, yT + 2.6 + rD * 1.04 + 1.9, -D * 0.1)))
  unir(cupula, 'cobre')
  const nucleo = new THREE.BoxGeometry(W * 0.78, H - 0.4, D - 0.4).translate(0, y0 + H / 2, 0).applyMatrix4(giro)
  return { filas, nucleo, altura: yT + 2.6 + rD + 2.5 }
}

/** Anillo de bloques (muro de la choza): cajas tangentes al círculo con juntas y una puerta abajo. */
function geometriaAnillo(r: number, espesor: number, y0: number, y1: number, n: number, giro: number, puerta: boolean, semilla: number) {
  const rnd = azar(semilla)
  const partes: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), arriba = new THREE.Vector3(0, 1, 0)
  for (let k = 0; k < n; k++) {
    const t = giro + ((k + 0.5) / n) * Math.PI * 2 + (rnd() - 0.5) * 0.04
    if (puerta && Math.abs(Math.atan2(Math.sin(t - PUERTA), Math.cos(t - PUERTA))) < 0.38) continue
    const ancho = (2 * Math.PI * r) / n - 0.12 - rnd() * 0.08
    const alto = y1 - y0 - 0.08
    q.setFromAxisAngle(arriba, -t + Math.PI / 2)
    m.compose(new THREE.Vector3(Math.cos(t) * r, y0 + alto / 2 + 0.04, Math.sin(t) * r), q, new THREE.Vector3(1, 1, 1))
    partes.push(caja(ancho, alto, espesor * (0.92 + rnd() * 0.16), 0, m).toNonIndexed())
  }
  return mergeGeometries(partes) as THREE.BufferGeometry
}

/** Anillo de paja del techo de la choza: un cono truncado que se monta sobre el anterior. */
function geometriaPaja(rAbajo: number, rArriba: number, y: number, alto: number) {
  const g = new THREE.CylinderGeometry(rArriba, rAbajo, alto, 28, 3, true)
  g.translate(0, y + alto / 2, 0)
  return conAtributos(g, 0, 0.5)
}

export class Escena {
  private renderer: THREE.WebGLRenderer
  private escena = new THREE.Scene()
  private camara: THREE.PerspectiveCamera
  private composer: EffectComposer | null = null
  private bloom: UnrealBloomPass | null = null
  private reloj = new THREE.Clock()
  private suelo!: THREE.ShaderMaterial
  private red!: THREE.ShaderMaterial
  private polvo!: THREE.Points
  private loteGrupo = new THREE.Group()
  private loteMat = new THREE.MeshBasicMaterial({ color: HIELO, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  private iglu = new THREE.Group()
  private altura = 10 // alto del objeto (para encuadrar la cámara)
  private hiladas: Hilada[] = [] // las del edificio (sistemas, despiece)
  private etapas: Etapa[] = []
  private nucleo = new THREE.MeshBasicMaterial({ color: CALIDA.clone(), toneMapped: false })
  private brilloNucleo = 0
  private separacion = 0
  private haces: THREE.LineSegments | null = null
  private camBase = new THREE.Vector3()
  private camMira = new THREE.Vector3()
  private punto = new THREE.Vector2()
  private cursor = new THREE.Vector2()
  private punteroActivo = false
  private rayo = new THREE.Raycaster()
  private cursorEn = new THREE.Vector3(0, -999, 0)
  private cursorObjetivo = new THREE.Vector3()
  private tocando = false
  private cursorF = 0
  private fase0 = 0
  private movido = false
  private ultimoRayo = 0
  private encendido = 0
  private auras: THREE.Mesh[] = []
  private avance = 0
  private destaque = -1
  private animando = 0
  private visible = true
  // Freno de calidad: si el equipo no sostiene ~40 cuadros por segundo, se apaga el resplandor y se baja la resolución.
  // Es lo que hacía sentir lento el scroll en computadoras con gráficos integrados (el celular ya va en modo liviano).
  private cuadros: number[] = []
  private ultimoCuadro = 0
  private frenado = false
  private lote: Punto[] = LOTE_BASE
  private R = 10
  private corrido = 0
  private corridoY = 0
  private ancho = 1
  private alto = 1
  /** Mutación por sección: 0 = edificio · 1 = universidad (iAcademy) · 2 = el retrato de Byron hecho de luz. */
  private mutacion = 0
  private retrato: THREE.Points | null = null
  private retratoMat: THREE.ShaderMaterial | null = null
  private retratoAlto = 27
  private urlRetrato = ''
  private tec: CapaTecnica | null = null

  constructor(private canvas: HTMLCanvasElement, private op: OpcionesEscena) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !op.liviana, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, op.liviana ? 1 : 1.5))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.setClearColor(NOCHE, 1)
    this.escena.fog = new THREE.FogExp2(NOCHE, 0.0065)
    this.camara = new THREE.PerspectiveCamera(38, 1, 0.5, 900)
    this.armarSuelo(); this.armarRed(); this.armarPolvo()
    this.escena.add(this.loteGrupo, this.iglu)
    if (op.capa) { this.tec = new CapaTecnica(op.capa, this.iglu, op.liviana); this.escena.add(this.tec.grupo) }
    this.construir(this.lote)
    if (!op.liviana) {
      this.composer = new EffectComposer(this.renderer)
      this.composer.addPass(new RenderPass(this.escena, this.camara))
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.3, 0.86)
      this.composer.addPass(this.bloom)
      this.composer.addPass(new OutputPass())
    }
    this.medir()
    this.ponerAvance(0)
    if (op.quieta) this.dibujar(); else this.bucle()
  }

  private armarSuelo() {
    this.suelo = new THREE.ShaderMaterial({
      vertexShader: sueloVert, fragmentShader: sueloFrag, transparent: true, depthWrite: false,
      uniforms: { uTiempo: { value: 0 }, uAparece: { value: 0 }, uPulso: { value: 1 }, uCalor: { value: 0 }, uRadio: { value: 10 }, uPuerta: { value: PUERTA }, uCentro: { value: new THREE.Vector2() }, uEdad: { value: 9 }, uFuerza: { value: 0 },
        uColor: { value: new THREE.Color('#3f4b57') }, uLuz: { value: LUZ }, uCalida: { value: CALIDA } },
    })
    const g = new THREE.PlaneGeometry(560, 560, 1, 1); g.rotateX(-Math.PI / 2)
    this.escena.add(new THREE.Mesh(g, this.suelo))
  }

  /** Puntos al azar en una cúpula alrededor del lote, unidos con sus vecinos cercanos. */
  private armarRed() {
    const n = this.op.liviana ? 90 : 180
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 70, y = Math.random() * 46 * (1 - (r - 30) / 110)
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
    }
    const pos: number[] = [], dist: number[] = []
    for (let i = 0; i < n; i++) {
      const cerca = pts.map((p, j) => ({ j, d: p.distanceTo(pts[i]) })).filter((x) => x.j !== i).sort((a, b) => a.d - b.d).slice(0, 3)
      for (const { j } of cerca) { pos.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z); dist.push(pts[i].length(), pts[j].length()) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aD', new THREE.Float32BufferAttribute(dist, 1))
    this.red = new THREE.ShaderMaterial({ vertexShader: redVert, fragmentShader: redFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTiempo: { value: 0 }, uOpacidad: { value: 0 }, uColor: { value: LUZ } } })
    this.escena.add(new THREE.LineSegments(g, this.red))
  }

  private armarPolvo() {
    const n = this.op.liviana ? 300 : 900
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 220; p[i * 3 + 1] = Math.random() * 70; p[i * 3 + 2] = (Math.random() - 0.5) * 220 }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    this.polvo = new THREE.Points(g, new THREE.PointsMaterial({ color: HIELO, size: 0.35, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }))
    this.escena.add(this.polvo)
  }

  /** Dibuja el lote (bordes de luz) y levanta sobre él un iglú del tamaño que cabe en el lote. */
  construir(lote: Punto[]) {
    this.lote = lote.length >= 3 ? lote : LOTE_BASE
    for (const o of [...this.loteGrupo.children]) { this.loteGrupo.remove(o); (o as THREE.Mesh).geometry?.dispose() }
    for (const e of this.etapas) for (const h of e.hiladas) { h.hielo.dispose(); h.alambre.dispose() }
    for (const m of this.auras) (m.material as THREE.Material).dispose()
    this.iglu.traverse((o) => { if (o !== this.iglu) (o as THREE.Mesh).geometry?.dispose() })
    ;(this.haces?.material as THREE.Material | undefined)?.dispose(); this.haces = null
    this.iglu.clear()
    this.hiladas = []
    // El retrato vivía dentro del objeto: se rehace con el lote nuevo.
    this.retratoMat?.dispose(); this.retrato = null; this.retratoMat = null

    // Bordes del lote: cintas finas sobre el suelo (con bloom se ven como luz).
    for (let i = 0; i < this.lote.length; i++) {
      const a = this.lote[i], b = this.lote[(i + 1) % this.lote.length]
      const largo = Math.hypot(b.x - a.x, b.y - a.y)
      const cinta = new THREE.Mesh(new THREE.BoxGeometry(largo + 0.35, 0.1, 0.35), this.loteMat)
      cinta.position.set((a.x + b.x) / 2, 0.05, (a.y + b.y) / 2)
      cinta.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x)
      this.loteGrupo.add(cinta)
    }

    // El iglú va en el centro del lote, con el radio que cabe (distancia al borde más cercano, con aire).
    const cx = this.lote.reduce((s, p) => s + p.x, 0) / this.lote.length, cz = this.lote.reduce((s, p) => s + p.y, 0) / this.lote.length
    let minimo = Infinity
    for (let i = 0; i < this.lote.length; i++) {
      const a = this.lote[i], b = this.lote[(i + 1) % this.lote.length]
      const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cz - a.y) * dy) / (dx * dx + dy * dy || 1)))
      minimo = Math.min(minimo, Math.hypot(a.x + t * dx - cx, a.y + t * dy - cz))
    }
    this.R = Math.max(3, Math.min(14, minimo * 0.8))
    this.iglu.position.set(cx, 0, cz)
    this.suelo.uniforms.uRadio.value = this.R
    ;(this.suelo.uniforms.uCentro.value as THREE.Vector2).set(cx, cz)

    // Materiales por fila: cada etapa tiene su material (nieve, adobe, paja, hormigón, teja).
    const C3 = (r: number, g: number, b: number) => new THREE.Color(r, g, b)
    const MATERIAL = {
      nieve: { a: C3(0.46, 0.55, 0.66), b: C3(0.93, 0.97, 1.0), relieve: 0.45, calido: CALIDA },
      adobe: { a: C3(0.42, 0.3, 0.21), b: C3(0.8, 0.64, 0.47), relieve: 0.5, calido: new THREE.Color('#ffd7a0') },
      paja: { a: C3(0.46, 0.36, 0.16), b: C3(0.88, 0.76, 0.44), relieve: 0.8, calido: new THREE.Color('#ffd7a0') },
      hormigon: { a: C3(0.42, 0.41, 0.39), b: C3(0.93, 0.91, 0.87), relieve: 0.12, calido: new THREE.Color('#ffe6c4') },
      teja: { a: C3(0.32, 0.14, 0.09), b: C3(0.72, 0.38, 0.25), relieve: 0.35, calido: new THREE.Color('#ffe6c4') },
      piedra: { a: C3(0.52, 0.5, 0.47), b: C3(0.97, 0.95, 0.9), relieve: 0.14, calido: new THREE.Color('#ffe2b8') },
      cobre: { a: C3(0.16, 0.3, 0.27), b: C3(0.44, 0.68, 0.6), relieve: 0.3, calido: new THREE.Color('#fff0c8') },
    }
    type Mat = keyof typeof MATERIAL
    // Con la capa técnica, los materiales casi sin color: una maqueta blanca de estudio, no un videojuego.
    if (this.tec) {
      const gris = (c: THREE.Color, k: number) => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; return new THREE.Color(lerp(c.r, l, k), lerp(c.g, l, k), lerp(c.b, l, k)) }
      for (const m of Object.values(MATERIAL)) { m.a = gris(m.a, 0.8); m.b = gris(m.b, 0.8) }
    }
    const fila = (lista: Hilada[], g: THREE.BufferGeometry, mat: Mat) => {
      const M = MATERIAL[mat]
      const hielo = new THREE.ShaderMaterial({ vertexShader: bloqueVert, fragmentShader: bloqueFrag, transparent: true, side: THREE.DoubleSide,
        uniforms: { uLuz: { value: 0 }, uSolido: { value: 0 }, uTiempo: { value: 0 }, uDestaque: { value: 0 }, uPulsoY: { value: -10 }, uLatido: { value: 0 },
          uFrio: { value: HIELO }, uCalido: { value: M.calido }, uLima: { value: LIMA }, uRelieve: { value: M.relieve }, uCursor: { value: new THREE.Vector3(0, -999, 0) }, uCursorF: { value: 0 },
          uBaseA: { value: M.a }, uBaseB: { value: M.b } } })
      const alambre = new THREE.LineBasicMaterial({ color: LUZ, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      const grupo = new THREE.Group()
      grupo.add(new THREE.Mesh(g, hielo), new THREE.LineSegments(new THREE.EdgesGeometry(g, 35), alambre))
      this.iglu.add(grupo)
      lista.push({ grupo, hielo, alambre, alambreBase: 0 })
    }
    const nucleoDe = (g: THREE.BufferGeometry) => { const n = new THREE.Mesh(g, this.nucleo); n.visible = false; this.iglu.add(n); return n }
    const R = this.R
    this.etapas = []

    // 1 · Iglú: nieve en bloques, la luz por las juntas.
    {
      const lista: Hilada[] = [], espesor = R * 0.11, dPh = (Math.PI / 2) / (HILADAS + 0.55)
      for (let i = 0; i <= HILADAS; i++) {
        const ph0 = i * dPh, ph1 = i === HILADAS ? Math.PI / 2 : (i + 1) * dPh
        const n = i === HILADAS ? 1 : Math.max(5, Math.round((2 * Math.PI * R * Math.cos((ph0 + ph1) / 2)) / (R * dPh * 1.35)))
        fila(lista, geometriaHilada(R, espesor, ph0, ph1, n, (i % 2) * (Math.PI / n), i < 2, 321 + i * 97), 'nieve')
      }
      this.etapas.push({ hiladas: lista, nucleo: nucleoDe(new THREE.SphereGeometry(R * 0.72, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), altura: R,
        crece: [0.1, 0.24], solido: [0.17, 0.28], luz: [0.25, 0.33], sale: [0.36, 0.42], presencia: 0 })
    }
    // 2 · Choza: muro de adobe en hiladas y techo cónico de paja en anillos.
    {
      const lista: Hilada[] = [], rc = R * 0.72, alto = 1.15, filas = 4
      for (let i = 0; i < filas; i++) fila(lista, geometriaAnillo(rc, 0.45, i * alto, (i + 1) * alto, Math.max(8, Math.round((2 * Math.PI * rc) / 1.4)), (i % 2) * 0.2, i < 2, 50 + i), 'adobe')
      const y0 = filas * alto, anillos = 4
      for (let i = 0; i < anillos; i++) {
        const f0 = i / anillos, f1 = (i + 1) / anillos
        fila(lista, geometriaPaja(rc * 1.25 * (1 - f0) + 0.25, rc * 1.25 * (1 - f1) + 0.15, y0 + f0 * rc * 1.3 - 0.15, rc * 1.3 / anillos + 0.3), 'paja')
      }
      this.etapas.push({ hiladas: lista, nucleo: nucleoDe(new THREE.CylinderGeometry(rc * 0.85, rc * 0.85, filas * alto, 24).translate(0, filas * alto / 2, 0)), altura: filas * alto + rc * 1.3,
        crece: [0.38, 0.47], solido: [0.42, 0.5], luz: [0.47, 0.53], sale: [0.55, 0.6], presencia: 0 })
    }
    // 3 · Casa: dos pisos de hormigón con ventanas y jardín, y techo a dos aguas de teja.
    {
      const lista: Hilada[] = [], a = Math.min(R * 0.75, 5), b = Math.min(R * 0.55, 3.8)
      const planta = [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b }]
      for (let i = 0; i < 2; i++) fila(lista, geometriaPiso(planta, i, i === 0, 600 + i * 13, 3), 'hormigon')
      const perfil = new THREE.Shape([new THREE.Vector2(-b * 1.15, 0), new THREE.Vector2(b * 1.15, 0), new THREE.Vector2(0, b * 0.95)])
      const techo = new THREE.ExtrudeGeometry(perfil, { depth: a * 2.2, bevelEnabled: false })
      techo.translate(0, 0, -a * 1.1); techo.rotateY(Math.PI / 2); techo.translate(0, 2 * ALTO_PISO, 0)
      fila(lista, conAtributos(techo, 0, 0.5), 'teja')
      const caja3 = new THREE.BoxGeometry(a * 1.8, 2 * ALTO_PISO - 0.6, b * 1.8).translate(0, ALTO_PISO, 0)
      this.etapas.push({ hiladas: lista, nucleo: nucleoDe(caja3), altura: 2 * ALTO_PISO + b,
        crece: [0.56, 0.66], solido: [0.61, 0.69], luz: [0.66, 0.72], sale: [0.74, 0.79], presencia: 0 })
    }
    // 4 · Edificio: la planta es el lote encogido (retiros); un piso por fila. Es el que queda (sistemas, despiece).
    {
      const planta = this.lote.map((p) => ({ x: (p.x - cx) * 0.6, y: (p.y - cz) * 0.6 }))
      for (let i = 0; i < PISOS_EDIFICIO; i++) fila(this.hiladas, geometriaPiso(planta, i, i === 0, 777 + i * 31, PISOS_EDIFICIO), 'hormigon')
      const altura = PISOS_EDIFICIO * ALTO_PISO
      const pos: number[] = []
      for (const p of planta) pos.push(p.x * 1.08, 0, p.y * 1.08, p.x * 1.08, altura + 2, p.y * 1.08)
      const gh = new THREE.BufferGeometry(); gh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      this.haces = new THREE.LineSegments(gh, new THREE.LineBasicMaterial({ color: CALIDA, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
      this.iglu.add(this.haces)
      const forma = new THREE.Shape(planta.map((p) => new THREE.Vector2(p.x * 0.9, -p.y * 0.9)))
      const tramos: THREE.BufferGeometry[] = []
      for (let i = 0; i < PISOS_EDIFICIO; i++) {
        if (VACIO.includes(i)) continue
        const g = new THREE.ExtrudeGeometry(forma, { depth: ALTO_PISO - 0.5, bevelEnabled: false })
        g.rotateX(-Math.PI / 2); g.translate(0, i * ALTO_PISO + 0.35, 0)
        tramos.push(g)
      }
      this.etapas.push({ hiladas: this.hiladas, nucleo: nucleoDe(mergeGeometries(tramos) as THREE.BufferGeometry), altura,
        crece: [0.78, 0.9], solido: [0.84, 0.93], luz: [0.9, 0.97], saleMut: [0.05, 0.45], presencia: 0 })
    }
    // 5 · Universidad (iAcademy): llega cuando el edificio se va, en el eje de la mutación. Se va cuando llega el retrato.
    {
      const u = geometriaUniversidad(R), lista: Hilada[] = []
      for (const f of u.filas) fila(lista, f.g, f.mat)
      this.etapas.push({ hiladas: lista, nucleo: nucleoDe(u.nucleo), altura: u.altura, eje: 'mutacion',
        crece: [0.25, 0.7], solido: [0.4, 0.8], luz: [0.65, 0.92], sale: [1.02, 1.4], presencia: 0 })
    }
    // Capa técnica: las llamadas de cada etapa (en coordenadas del objeto) y lo demás (cotas, ejes, gente, autos, instalaciones).
    if (this.tec) {
      const es = (n: number) => n.toFixed(2).replace('.', ','), en = (n: number) => n.toFixed(2)
      const rc = R * 0.72, a = Math.min(R * 0.75, 5), b = Math.min(R * 0.55, 3.8)
      const planta = this.lote.map((p) => ({ x: (p.x - cx) * 0.6, y: (p.y - cz) * 0.6 }))
      const alto = PISOS_EDIFICIO * ALTO_PISO
      const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
      const notas: Nota[][] = [
        [
          { p: v(0, R, 0), n: '01', es: ['Bóveda autoportante', 'Bloques de nieve compactada'], en: ['Self-supporting dome', 'Packed snow blocks'], dx: 90, dy: -90 },
          { p: v(-R * 0.95, R * 0.35, 0), n: '02', es: ['Hiladas trabadas', 'Juntas desfasadas en espiral'], en: ['Interlocked courses', 'Staggered spiral joints'], dx: -110, dy: -60 },
          { p: v(Math.cos(PUERTA) * R, R * 0.15, Math.sin(PUERTA) * R), n: '03', es: ['Acceso bajo', 'Túnel que corta el viento'], en: ['Low entrance', 'Tunnel against the wind'], dx: 100, dy: 50 },
        ],
        [
          { p: v(0, 4.6 + rc * 1.3, 0), n: '01', es: ['Cubierta de paja', 'Cono ventilado, pendiente fuerte'], en: ['Thatched roof', 'Ventilated cone, steep pitch'], dx: 90, dy: -80 },
          { p: v(rc, 2.3, 0), n: '02', es: ['Muro de adobe', `e = ${es(0.45)} m · tierra y paja`], en: ['Adobe wall', `t = ${en(0.45)} m · earth and straw`], dx: 110, dy: -30 },
          { p: v(-rc, 0.6, 0), n: '03', es: ['Cimiento de piedra', 'Aísla el muro de la humedad'], en: ['Stone footing', 'Keeps the wall dry'], dx: -110, dy: 40 },
        ],
        [
          { p: v(0, 2 * ALTO_PISO + b * 0.95, 0), n: '01', es: ['Cubierta a dos aguas', 'Teja sobre estructura de madera'], en: ['Gable roof', 'Tiles on a timber frame'], dx: 90, dy: -80 },
          { p: v(a, ALTO_PISO, 0), n: '02', es: ['Losa de entrepiso', `h = ${es(ALTO_PISO)} m de piso a piso`], en: ['Floor slab', `h = ${en(ALTO_PISO)} m floor to floor`], dx: 110, dy: -20 },
          { p: v(-a, ALTO_PISO / 2, b), n: '03', es: ['Muros y vanos', 'Ventanas para luz y ventilación'], en: ['Walls and openings', 'Windows for light and air'], dx: -110, dy: 40 },
        ],
        [
          { p: v(0, alto, 0), n: '01', es: ['Cubierta y terraza', `${PISOS_EDIFICIO} pisos · h = ${es(alto)} m`], en: ['Roof and terrace', `${PISOS_EDIFICIO} floors · h = ${en(alto)} m`], dx: 100, dy: -70 },
          { p: v(planta[1].x * 0.9, (VACIO[0] + 1) * ALTO_PISO, planta[1].y * 0.9), n: '02', es: ['Doble altura', `Vacío con árbol, pisos ${VACIO[0] + 1} y ${VACIO[1] + 1}`], en: ['Double height', `Void with a tree, floors ${VACIO[0] + 1} and ${VACIO[1] + 1}`], dx: 120, dy: -10 },
          { p: v(0.6, ALTO_PISO * 3, 0), n: '03', es: ['Núcleo de instalaciones', 'Agua · electricidad · datos'], en: ['Services core', 'Water · power · data'], dx: -130, dy: -40 },
          { p: v(planta[3 % planta.length].x, 0.5, planta[3 % planta.length].y), n: '04', es: ['Retiros', 'Lo que la norma deja libre'], en: ['Setbacks', 'What zoning keeps open'], dx: -110, dy: 50 },
        ],
      ]
      this.tec.armar(this.lote, cx, cz, R, notas, planta, ALTO_PISO, PISOS_EDIFICIO)
    }
    // Dos auras (el «pum» y el «pum» del latido) que salen del iglú y se desvanecen en el aire.
    this.auras = [0, 1].map(() => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(Math.max(R, 4), 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.ShaderMaterial({ vertexShader: auraVert, fragmentShader: auraFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uFuerza: { value: 0 }, uColor: { value: CALIDA.clone() } } }))
      this.iglu.add(m)
      return m
    })
    if (this.urlRetrato) { const u = this.urlRetrato; this.urlRetrato = ''; this.cargarRetrato(u) }
    this.ponerAvance(this.avance)
  }

  /**
   * 0.00–0.12 aparece el terreno y se dibuja el lote · 0.10–0.42 el iglú · 0.38–0.60 la choza · 0.56–0.79 la casa ·
   * 0.78–0.97 el edificio (se queda). Cada etapa crece en alambre, se vuelve sólida, se enciende y se disuelve al llegar la siguiente.
   */
  /** Lo que pide el scroll: el objeto llega ahí suavemente, cuadro a cuadro (la rueda del mouse salta de a 100 px). */
  seguirAvance(p: number) { this.objetivo = Math.min(1, Math.max(0, p)) }

  ponerAvance(p: number) {
    this.objetivo = null
    this.avance = Math.min(1, Math.max(0, p))
    const a = this.avance
    this.suelo.uniforms.uAparece.value = suave(0, 0.12, a)
    this.loteMat.opacity = suave(0.04, 0.16, a) * (1 - suave(0.55, 0.8, a) * 0.6) * (1 - suave(1, 1.4, this.mutacion))
    this.red.uniforms.uOpacidad.value = suave(0.15, 0.35, a) * (1 - suave(0.7, 0.95, a) * 0.6) * 0.45
    // Cada etapa: crece en alambre fila por fila, se vuelve sólida, se enciende desde abajo y, si no es la última,
    // se disuelve de arriba hacia abajo con un destello de alambre mientras sube la siguiente.
    let suma = 0, alturaPond = 0, encendido = 0
    const m = this.mutacion
    const estadoEtapas: { presencia: number; solido: number }[] = []
    let pisosArriba = 0
    for (const e of this.etapas) {
      const n = e.hiladas.length, ultima = e.hiladas === this.hiladas
      const x = e.eje === 'mutacion' ? m : a
      const crece = suave(e.crece[0], e.crece[1], x) * n, solido = suave(e.solido[0], e.solido[1], x) * n, llena = suave(e.luz[0], e.luz[1], x) * n
      // La universidad se va al llegar al final aunque no haya retrato: si se quedara, taparía el cierre (nombre y botones).
      const vaSale = e.sale ? suave(e.sale[0], e.sale[1], x) : 0
      const fueraF = Math.max(vaSale, e.saleMut ? suave(e.saleMut[0], e.saleMut[1], m) : 0)
      const sale = fueraF * (n + 1)
      e.hiladas.forEach((h, i) => {
        const s = tramo(crece - i), so = tramo(solido - i), luz = tramo(llena - i), fuera = tramo(sale - (n - 1 - i))
        const destello = fuera * (1 - fuera) * 4
        h.grupo.visible = s * (1 - fuera) > 0.001 || destello > 0.02
        const sep = ultima ? this.separacion : 0
        // Despiece («el giro»), solo en el edificio: los pisos se separan y giran apenas, alternados.
        h.grupo.position.y = (1 - s) * Math.max(this.R, 4) * 0.4 + fuera * 3 + i * sep * ALTO_PISO * 0.9
        h.grupo.rotation.y = (i % 2 ? 1 : -1) * sep * 0.07
        // Con la capa técnica, las aristas quedan dibujadas sobre lo sólido, como un plano.
        h.alambreBase = s * (1 - fuera) * (1 - so * (this.tec ? 0.6 : 0.85)) + destello
        h.alambre.opacity = h.alambreBase
        h.hielo.uniforms.uSolido.value = so * (1 - fuera)
        h.hielo.uniforms.uLuz.value = luz * (1 - fuera)
        h.hielo.uniforms.uDestaque.value = ultima && this.destaque === i ? 1 : 0
      })
      e.presencia = suave(e.crece[0], e.crece[1], x) * (1 - fueraF)
      estadoEtapas.push({ presencia: e.presencia, solido: suave(e.solido[0], e.solido[1], x) })
      if (ultima) pisosArriba = crece
      const lit = suave(e.luz[0], e.luz[1], x) * (fueraF > 0.02 ? 0 : 1)
      e.nucleo.visible = lit > 0.01 && (!ultima || this.separacion < 0.05)
      encendido = Math.max(encendido, lit)
      suma += e.presencia; alturaPond += e.presencia * e.altura
    }
    // El retrato también cuenta para encuadrar la cámara.
    const mezcla = this.retrato ? suave(1.05, 1.85, m) : 0
    if (this.retrato && this.retratoMat) { this.retrato.visible = mezcla > 0.001; this.retratoMat.uniforms.uMezcla.value = mezcla }
    suma += mezcla * 1.5; alturaPond += mezcla * 1.5 * this.retratoAlto
    this.altura = suma > 0.01 ? alturaPond / suma : this.R
    this.encendido = encendido
    this.brilloNucleo = encendido * 0.6
    this.nucleo.color.copy(CALIDA).multiplyScalar(this.brilloNucleo)
    this.suelo.uniforms.uCalor.value = encendido
    if (this.haces) { this.haces.scale.y = 1 + this.separacion * 0.9; (this.haces.material as THREE.LineBasicMaterial).opacity = this.separacion * 0.85 }
    // Menos resplandor de videojuego: la luz se queda, pero contenida (Byron: «que no parezca videojuego, que se vea arquitectónico»).
    if (this.bloom) this.bloom.strength = this.tec ? 0.16 + this.encendido * 0.12 : 0.3 + this.encendido * 0.2
    this.tec?.actualizar({ avance: a, mutacion: m, etapas: estadoEtapas, pisos: pisosArriba })
    this.moverCamara(a)
    if (this.op.quieta) this.dibujar()
  }

  /** Mutación por sección (0 → 2): edificio → universidad → retrato. */
  mutar(f: number) { this.mutacion = Math.max(0, Math.min(2, f)); this.ponerAvance(this.avance) }

  /** Arma el retrato de partículas desde la foto (se muestra al final del recorrido). Sin foto o sin permiso CORS, no hay retrato. */
  cargarRetrato(url: string) {
    if (!url || this.retrato) return
    this.urlRetrato = url
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const W = this.op.liviana ? 96 : 150, H = Math.round(W * Math.min(1.6, Math.max(0.9, img.height / img.width)))
      const c = document.createElement('canvas'); c.width = W; c.height = H
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0, W, H)
      let px: Uint8ClampedArray
      try { px = ctx.getImageData(0, 0, W, H).data } catch { return } // la foto no permite leerla (CORS)
      const alto = this.retratoAlto, ancho = (alto * W) / H, base = -0.5
      const pos: number[] = [], ori: number[] = [], col: number[] = [], az: number[] = []
      const rnd = azar(7)
      // Recorte: el color del fondo se estima con el borde de la foto (arriba y a los lados); lo que se le parece no entra.
      let fr = 0, fg = 0, fb = 0, nf = 0
      const muestra = (x: number, y: number) => { const i = (y * W + x) * 4; fr += px[i]; fg += px[i + 1]; fb += px[i + 2]; nf++ }
      for (let x = 0; x < W; x++) { muestra(x, 0); muestra(x, 1) }
      for (let y = 0; y < H * 0.6; y++) { muestra(0, y); muestra(1, y); muestra(W - 1, y); muestra(W - 2, y) }
      fr /= nf * 255; fg /= nf * 255; fb /= nf * 255
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255
        if (Math.hypot(r - fr, g - fg, b - fb) < 0.16) continue
        const lum = r * 0.3 + g * 0.59 + b * 0.11
        // Viñeta ovalada: la foto se funde con la noche como en un retrato de estudio.
        const dx = (x / W - 0.5) / 0.5, dy = (y / H - 0.46) / 0.56
        const vin = 1 - suave(0.7, 1.0, Math.hypot(dx, dy))
        if (vin < 0.04 || lum < 0.035 || rnd() > 0.6 + vin * 0.4) continue
        pos.push((x / W - 0.5) * ancho + (rnd() - 0.5) * 0.12, base + (1 - y / H) * alto + (rnd() - 0.5) * 0.12, (lum - 0.5) * 2.4 * vin)
        // Salen de la universidad: una nube alrededor del volumen del edificio.
        const a2 = rnd() * Math.PI * 2, rr = 4 + rnd() * this.R * 1.6
        ori.push(Math.cos(a2) * rr, rnd() * 18, Math.sin(a2) * rr)
        // Más luz que la foto: el retrato tiene que brillar sobre la noche.
        const k = vin * 1.35
        col.push(Math.min(1.2, Math.pow(r, 0.8) * k), Math.min(1.2, Math.pow(g, 0.8) * k), Math.min(1.2, Math.pow(b, 0.8) * k))
        az.push(rnd())
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('aOrigen', new THREE.Float32BufferAttribute(ori, 3))
      geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3))
      geo.setAttribute('aAzar', new THREE.Float32BufferAttribute(az, 1))
      this.retratoMat = new THREE.ShaderMaterial({ vertexShader: retratoVert, fragmentShader: retratoFrag, transparent: true, depthWrite: false,
        uniforms: { uMezcla: { value: 0 }, uTiempo: { value: 0 }, uLatido: { value: 0 }, uTam: { value: 0 }, uCursor: { value: new THREE.Vector2(9, 9) }, uCursorF: { value: 0 }, uLima: { value: LIMA } } })
      this.retrato = new THREE.Points(geo, this.retratoMat)
      this.retrato.rotation.y = Math.PI / 2 - ANG_CAMARA
      this.retrato.frustumCulled = false
      this.retrato.visible = false
      this.iglu.add(this.retrato)
      this.medirPuntos()
      this.ponerAvance(this.avance)
    }
    img.src = url
  }

  private medirPuntos() {
    if (this.retratoMat) this.retratoMat.uniforms.uTam.value = (this.alto / 900) * 165 * Math.min(window.devicePixelRatio || 1, this.op.liviana ? 1 : 1.5) * (this.op.liviana ? 1.35 : 1)
  }

  /** Enciende una hilada en lima (capítulo de los sistemas). -1 = ninguna. */
  destacar(i: number) { this.destaque = i; this.ponerAvance(this.avance) }
  /** Despiece del objeto: 0 = armado, 1 = abierto piso por piso con haces de luz que unen las capas. */
  separar(f: number) { this.separacion = Math.max(0, Math.min(1, f)); this.ponerAvance(this.avance) }
  get pisosTotales() { return this.hiladas.length }

  private moverCamara(a: number) {
    const alto = this.altura * (1 + this.separacion * 0.9)
    const H = Math.max(this.R, alto * 0.55)
    // Tramo 1: desde arriba, mirando el lote como en un plano · Tramo 2: baja en diagonal mientras se levanta ·
    // Tramo 3: gira hacia la puerta encendida · Tramo 4: se acerca.
    const t1 = suave(0, 0.3, a), t2 = suave(0.3, 0.75, a), t3 = suave(0.75, 1, a)
    const ang = lerp(-0.6, 0.6, t2) + t3 * (PUERTA - 0.6) * 0.85
    // Mientras se cuentan los capítulos el objeto se ve de cerca (en escritorio comparte la pantalla con el texto); al final la
    // cámara se abre lo justo para que el edificio entre entero, también en el celular.
    const vertical = this.ancho < this.alto
    const cerca = lerp(vertical ? 0.9 : 0.74, vertical ? 1.3 : 1.12, suave(0.8, 0.95, a))
    const radio = lerp(lerp(26, 95, t1), lerp(H * 4.2 + 12, H * 3.7 + 11, t3), t2) * lerp(1, cerca, t2)
    const y = lerp(lerp(150, 70, t1), lerp(H * 2.2, H * 1.15, t3), t2)
    const c = this.iglu.position
    this.camBase.set(c.x + Math.cos(ang) * radio, y, c.z + Math.sin(ang) * radio)
    this.camMira.set(c.x, lerp(0, alto * 0.45, Math.max(t2, t3)), c.z)
    this.aplicarCamara()
  }

  medir() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight
    if (w === this.ancho && h === this.alto) return
    this.ancho = w; this.alto = h
    this.renderer.setSize(w, h, false)
    this.composer?.setSize(w, h)
    this.bloom?.resolution.set(w / 2, h / 2)
    this.camara.aspect = w / h
    // En vertical la cámara se abre para que el iglú entre entero.
    this.camara.fov = w < h ? 52 : 38
    this.camara.updateProjectionMatrix()
    this.medirPuntos()
    this.correr(this.corrido, this.corridoY)
  }

  /**
   * Corre el objeto en la pantalla para dejar sitio al texto: `f` hacia la derecha (−0.5…0.5 del ancho) y `fy` hacia abajo
   * (−0.5…0.5 del alto). En el celular, el viaje lo baja a la mitad de abajo: el texto arriba, el objeto grande abajo.
   */
  correr(f: number, fy = 0) {
    this.corrido = f; this.corridoY = fy
    if (f || fy) this.camara.setViewOffset(this.ancho, this.alto, -f * this.ancho, -fy * this.alto, this.ancho, this.alto); else this.camara.clearViewOffset()
    if (this.op.quieta) this.dibujar()
  }

  pausar(pausado: boolean) { this.visible = !pausado }

  /** El cursor (o el dedo) en coordenadas de pantalla −1…1: la cámara y el objeto lo siguen como un imán. */
  puntero(x: number, y: number) { this.punto.set(x, y); this.punteroActivo = true; this.movido = true }
  soltar() { this.punteroActivo = false }
  /** Un clic: el objeto late en ese instante. */
  golpe() { this.fase0 = this.reloj.getElapsedTime() }

  private aplicarCamara() {
    // La cámara se corre hacia el cursor (paralaje) y sigue mirando al objeto.
    const der = new THREE.Vector3().subVectors(this.camMira, this.camBase).cross(new THREE.Vector3(0, 1, 0)).normalize()
    const d = this.camBase.distanceTo(this.camMira)
    this.camara.position.copy(this.camBase).addScaledVector(der, -this.cursor.x * d * 0.05).add(new THREE.Vector3(0, this.cursor.y * d * 0.035, 0))
    this.camara.lookAt(this.camMira)
  }

  private vigilarCuadros() {
    const ahora = performance.now()
    if (this.ultimoCuadro && !this.frenado) {
      this.cuadros.push(ahora - this.ultimoCuadro)
      if (this.cuadros.length >= 90) {
        const orden = [...this.cuadros].sort((a, b) => a - b)
        // Mediana sobre 90 cuadros: un tirón suelto (carga de una foto) no frena la escena.
        if (orden[45] > 25) this.frenar()
        this.cuadros = []
      }
    }
    this.ultimoCuadro = ahora
  }

  private frenar() {
    this.frenado = true
    this.composer?.dispose(); this.composer = null; this.bloom = null
    this.renderer.setPixelRatio(1)
    this.ancho = 0; this.medir()
  }

  private dibujar() {
    if (this.composer) this.composer.render(); else this.renderer.render(this.escena, this.camara)
    this.tec?.dibujar(this.camara, this.reloj.getElapsedTime(), this.ancho, this.alto)
  }

  /** La capa técnica se ve en el viaje (1) y se apaga en las demás secciones (0). */
  tecnico(f: number) { this.tec?.mostrar(f); if (this.op.quieta) this.dibujar() }
  /** Idioma de las llamadas y del cajetín. */
  idioma(i: 'es' | 'en') { if (this.tec) this.tec.idioma = i }

  private objetivo: number | null = null

  private bucle = () => {
    this.animando = requestAnimationFrame(this.bucle)
    if (!this.visible || document.hidden) { this.ultimoCuadro = 0; return }
    this.vigilarCuadros()
    const t = this.reloj.getElapsedTime()
    if (this.objetivo !== null) {
      const o = this.objetivo, d = o - this.avance
      if (Math.abs(d) < 0.0005) this.ponerAvance(o); else { this.ponerAvance(this.avance + d * 0.28); this.objetivo = o }
    }
    this.suelo.uniforms.uTiempo.value = t
    this.red.uniforms.uTiempo.value = t
    // Latido doble, como un corazón: «pum-pum» y pausa (ciclo de 1,7 s). Cada golpe sube la luz de adentro, hace respirar
    // al iglú, lanza una onda que sube por las juntas y suelta un aura de luz y un anillo por el suelo.
    const edad = (((t - this.fase0) % LATIDO) + LATIDO) % LATIDO
    // Imán: el cursor se sigue con suavidad; el objeto se inclina hacia él y la cámara se corre un poco.
    this.cursor.lerp(this.punteroActivo ? this.punto : new THREE.Vector2(), 0.06)
    this.iglu.rotation.set(-this.cursor.y * 0.05, this.cursor.x * 0.22, -this.cursor.x * 0.03)
    this.aplicarCamara()
    // Dónde toca el cursor al objeto: ahí nace el halo y las ondas.
    let toca = false
    // El rayo es caro (miles de triángulos): solo si el cursor se movió, y como mucho 20 veces por segundo.
    if (this.punteroActivo && this.encendido > 0.05 && this.movido && t - this.ultimoRayo > 0.05) {
      this.movido = false; this.ultimoRayo = t
      this.rayo.setFromCamera(this.punto, this.camara)
      const activa = this.etapas.reduce((m, e) => (e.presencia > m.presencia ? e : m), this.etapas[0])
      const hit = this.rayo.intersectObjects(activa.hiladas.filter((h) => h.grupo.visible).map((h) => h.grupo.children[0]), false)[0]
      this.tocando = !!hit
      if (hit) this.cursorObjetivo.copy(hit.point)
    }
    if (!this.punteroActivo) this.tocando = false
    if (this.tocando) { this.cursorEn.lerp(this.cursorObjetivo, 0.2); toca = true }
    this.cursorF += ((toca ? 1 : 0) - this.cursorF) * 0.08
    const golpe = (x: number) => (x < 0 ? 0 : (1 - Math.exp(-x * 45)) * Math.exp(-x * 7.5))
    const latido = (golpe(edad) + 0.6 * golpe(edad - 0.3)) * 1.35
    const on = 0.25 + 0.75 * this.encendido
    const pulsoY = edad * this.altura * 1.9 - this.altura * 0.15
    for (const e of this.etapas) for (const h of e.hiladas) {
      if (!h.grupo.visible) continue
      const u = h.hielo.uniforms; u.uTiempo.value = t; u.uLatido.value = latido * on; u.uPulsoY.value = pulsoY
      ;(u.uCursor.value as THREE.Vector3).copy(this.cursorEn); u.uCursorF.value = this.cursorF
      h.alambre.opacity = Math.min(1, h.alambreBase * (1 + latido * 1.4))
    }
    this.nucleo.color.copy(CALIDA).multiplyScalar(this.brilloNucleo * (1 + latido * 0.6))
    this.iglu.scale.setScalar(1 + (latido * (this.tec ? 0.007 : 0.018) + Math.sin(t * 1.3) * 0.003) * on)
    this.auras.forEach((m, i) => {
      const x = edad - i * 0.3
      const vive = x > 0 ? Math.pow(Math.max(0, 1 - x / 1.1), 2) : 0
      const e = 1.02 + Math.max(0, x) * 1.5
      m.scale.set(e, e * Math.min(1.6, Math.max(1, (this.altura * 0.6) / Math.max(this.R, 4))), e)
      // Antes de encender, el aura es un pulso frío y tenue; encendido, es la luz tibia de adentro.
      const u = (m.material as THREE.ShaderMaterial).uniforms
      ;(u.uColor.value as THREE.Color).copy(LUZ).lerp(CALIDA, this.encendido)
      u.uFuerza.value = vive * (i ? 0.16 : 0.28) * (0.15 + 0.85 * this.encendido) * (this.tec ? 0.45 : 1)
    })
    this.suelo.uniforms.uEdad.value = edad
    this.suelo.uniforms.uFuerza.value = on
    this.polvo.rotation.y = t * 0.01
    if (this.retrato?.visible && this.retratoMat) {
      const u = this.retratoMat.uniforms
      u.uTiempo.value = t; u.uLatido.value = latido * 0.6
      ;(u.uCursor.value as THREE.Vector2).copy(this.punto)
      u.uCursorF.value += ((this.punteroActivo ? 1 : 0) - u.uCursorF.value) * 0.1
    }
    this.dibujar()
  }

  dispose() {
    cancelAnimationFrame(this.animando)
    this.escena.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose() })
    this.tec?.dispose()
    this.composer?.dispose()
    this.renderer.dispose()
  }
}
