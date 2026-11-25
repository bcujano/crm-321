#!/usr/bin/env node
// Genera los videos explicativos de /aportantes con HyperFrames: voz por escena (Kokoro local, en español), mezcla, HTML + GSAP,
// `check` y render. Uso: node scripts/videos-aportantes/generar.mjs [id ...] [--salida carpeta] [--calidad draft|standard|high] [--sin-render]
// Necesita: Node 22+, FFmpeg, Chrome (lo trae HyperFrames) y un Python con kokoro-onnx y soundfile en HYPERFRAMES_PYTHON.
// Los MP4 no van a git: se suben a Storage y su URL va en `video` de src/data/aportantes-explicaciones.ts.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BBOX, C, topo } from './kit.mjs'
import { VIDEOS } from './guiones.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = resolve(AQUI, '../..')
const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d }
const SALIDA = resolve(opt('--salida', join(RAIZ, 'salida-videos')))
const CALIDAD = opt('--calidad', 'standard')
const VOZ = opt('--voz', 'em_alex')
const SIN_RENDER = args.includes('--sin-render')
const pedidos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')))
const TRABAJO = resolve(opt('--trabajo', join(SALIDA, '.proyectos')))
const HF = ['--yes', 'hyperframes@0.8.188']
const sh = (cmd, a, cwd) => execFileSync(cmd, a, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', env: process.env, maxBuffer: 1 << 26 })
const duracion = (f) => Number(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim())
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const r3 = (n) => Math.round(n * 1000) / 1000

/** Frases del subtítulo: por oración, partiendo las largas en dos. */
function frases(texto) {
  const partes = texto.match(/[^.:;?!]+[.:;?!]*/g)?.map((x) => x.trim()).filter(Boolean) || [texto]
  // Una frase de menos de 6 palabras se une a la siguiente (cada subtítulo debe poder leerse).
  const unidas = []
  for (const p of partes) { if (unidas.length && unidas[unidas.length - 1].split(' ').length < 6) unidas[unidas.length - 1] += ' ' + p; else unidas.push(p) }
  const out = []
  for (const p of unidas) {
    const w = p.split(' ')
    if (w.length <= 13) { out.push(p); continue }
    // Se corta en la coma más cercana a la mitad; si no hay, a la mitad.
    const comas = w.map((x, i) => (/,$/.test(x) && i > 2 && i < w.length - 3 ? i + 1 : 0)).filter(Boolean)
    const m = comas.length ? comas.reduce((a, c) => (Math.abs(c - w.length / 2) < Math.abs(a - w.length / 2) ? c : a)) : Math.ceil(w.length / 2)
    out.push(w.slice(0, m).join(' '), w.slice(m).join(' '))
  }
  return out
}

/** Código GSAP de una acción en el segundo `t`. */
function accion(a, t) {
  const [tipo, ...r] = a
  const sel = (id) => `'#${id}'`
  switch (tipo) {
    case 'aparece': return `tl.fromTo(${sel(r[0])}, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power4.out' }, ${r3(t)});`
    case 'sale': return `tl.to(${sel(r[0])}, { opacity: 0, y: -12, duration: 0.3, ease: 'power3.in' }, ${r3(t)});`
    case 'cruza': return accion(['sale', r[0]], t) + accion(['aparece', r[1]], t + 0.15)
    case 'pulso': return `tl.fromTo(${sel(r[0])}, { scale: 1 }, { scale: 1.12, duration: 0.28, ease: 'power2.out', yoyo: true, repeat: 1, transformOrigin: '50% 50%' }, ${r3(t)});`
    case 'dibuja': return `tl.fromTo('#${r[0]}-l', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, ${r3(t)}); tl.fromTo('#${r[0]}-p', { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${r3(t + 0.7)});`
    case 'aristas': return `tl.fromTo([${Array.from({ length: r[1] }, (_, i) => `'#${r[0]}-a${i}'`).join(',')}], { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out', stagger: 0.08 }, ${r3(t)});`
    case 'sube': return `tl.fromTo([${r[0].map((x) => `'#${x}'`).join(',')}], { opacity: 0, y: -70 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.16 }, ${r3(t)});`
    case 'luces': return `tl.to([${r[0].map((x) => `'#${x}'`).join(',')}], { attr: { fill: '${C.oro}' }, duration: 0.15, stagger: { each: 0.025, from: 'random' } }, ${r3(t)});`
    case 'sello': return `tl.fromTo(${sel(r[0])}, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)', transformOrigin: '50% 50%' }, ${r3(t)});`
    case 'trazo': return `tl.to(${sel(r[0])}, { strokeDashoffset: ${r3(1 - r[1])}, duration: 0.8, ease: 'power2.inOut' }, ${r3(t)});`
    case 'mueve': return `tl.to(${sel(r[0])}, { x: ${r3(r[1][0])}, y: ${r3(r[1][1])}, duration: 1, ease: 'power2.inOut' }, ${r3(t)});`
    case 'tipea': return `tl.fromTo(${sel(r[0])}, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'none', transformOrigin: '0% 50%' }, ${r3(t)});`
    case 'demuele': return `tl.to(${sel(r[0])}, { y: 70, opacity: 0, duration: 0.6, ease: 'power3.in' }, ${r3(t)});`
    case 'flujo': {
      const [lista, [dx, dy]] = r
      return lista.map((id, k) => { const t0 = t + k * 0.22; return `tl.fromTo('#${id}', { opacity: 0, x: 0, y: 0 }, { opacity: 1, duration: 0.12 }, ${r3(t0)}); tl.to('#${id}', { x: ${r3(dx)}, duration: 0.95, ease: 'none' }, ${r3(t0)}); tl.to('#${id}', { y: ${r3(dy / 2 - 150)}, duration: 0.47, ease: 'power1.out' }, ${r3(t0)}); tl.to('#${id}', { y: ${r3(dy)}, duration: 0.48, ease: 'power1.in' }, ${r3(t0 + 0.47)}); tl.to('#${id}', { opacity: 0, duration: 0.15 }, ${r3(t0 + 0.9)});` }).join(' ')
    }
    default: throw new Error(`Acción desconocida: ${tipo}`)
  }
}

function vozDeEscena(texto, carpeta) {
  const h = createHash('sha1').update(`${VOZ}|${texto}`).digest('hex').slice(0, 12)
  const f = join(carpeta, `voz-${h}.wav`)
  if (!existsSync(f)) sh('npx', [...HF, 'tts', texto, '-v', VOZ, '-l', 'es', '-o', f], carpeta)
  return f
}

function construir(v) {
  const proy = join(TRABAJO, v.id), assets = join(proy, 'assets')
  if (!existsSync(join(proy, 'hyperframes.json'))) sh('npx', [...HF, 'init', proy, '--skip-skills'], TRABAJO)
  mkdirSync(join(assets, 'fonts'), { recursive: true })
  copyFileSync(join(RAIZ, 'node_modules/gsap/dist/gsap.min.js'), join(assets, 'gsap.min.js'))
  copyFileSync(join(RAIZ, 'src/fuentes/anton-latin-400-normal.woff2'), join(assets, 'fonts/anton.woff2'))
  // 1 · Voz por escena y tiempos (la voz es el reloj)
  const INICIO = 0.5, PAUSA = 0.6, COLA = 1.6
  let t = INICIO
  const escenas = v.escenas.map((e, i) => {
    const archivo = vozDeEscena(e.voz, assets), d = duracion(archivo)
    const ini = t; t += d + (i === v.escenas.length - 1 ? COLA : PAUSA)
    return { ...e, archivo, d, ini, fin: t }
  })
  const TOTAL = r3(t)
  // 2 · Mezcla: cada voz en su segundo, normalizada a -16 LUFS
  const entradas = escenas.flatMap((e) => ['-i', e.archivo])
  const filtros = escenas.map((e, i) => `[${i}]adelay=${Math.round(e.ini * 1000)}:all=1[a${i}]`).join(';') + ';' + escenas.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${escenas.length}:normalize=0,apad,atrim=0:${TOTAL},loudnorm=I=-16:TP=-1.5:LRA=11[o]`
  sh('ffmpeg', ['-y', ...entradas, '-filter_complex', filtros, '-map', '[o]', '-ar', '48000', '-ac', '2', join(assets, 'voz.wav')], proy)
  // 3 · Cámara automática: en cada escena encuadra lo que queda a la vista al terminarla, dentro de la zona libre
  //     (a la derecha y debajo del titular, encima del subtítulo).
  BBOX.clear()
  const svgMundo = v.mundo()
  const ocultos = new Set([...svgMundo.matchAll(/id="([^"]+)" opacity="0"/g)].map((m) => m[1]))
  // Bóvedas y volúmenes de alambre no tienen opacidad: se «ven» recién cuando se dibujan sus aristas.
  const dibujados = new Set(escenas.flatMap((e) => (e.acciones || []).filter((a) => a[0] === 'aristas').map((a) => a[1])))
  const vis = new Set([...BBOX.keys()].filter((id) => !ocultos.has(id) && !dibujados.has(id) && !dibujados.has(id.replace(/-(caras|rotulo)$/, ''))))
  const ZONA = v.zona || [580, 290, 1820, 890]
  const camaras = escenas.map((e) => {
    for (const a of e.acciones || []) {
      const [tipo, x, y] = a
      if (tipo === 'aparece' || tipo === 'aristas') vis.add(x)
      else if (tipo === 'sale' || tipo === 'demuele') vis.delete(x)
      else if (tipo === 'cruza') { vis.delete(x); vis.add(y) }
      else if (tipo === 'sube') x.forEach((i) => vis.add(i))
    }
    const bs = [...vis].map((id) => BBOX.get(id)).filter(Boolean)
    if (!bs.length) return { x: 0, y: 0, s: 1 }
    const b = [Math.min(...bs.map((q) => q[0])), Math.min(...bs.map((q) => q[1])), Math.max(...bs.map((q) => q[2])), Math.max(...bs.map((q) => q[3]))]
    const s = Math.max(0.5, Math.min(v.zoomMax || 1.6, (ZONA[2] - ZONA[0]) / (b[2] - b[0]), (ZONA[3] - ZONA[1]) / (b[3] - b[1])))
    const cx = (ZONA[0] + ZONA[2]) / 2, cy = (ZONA[1] + ZONA[3]) / 2
    return { x: r3(cx - 960 - ((b[0] + b[2]) / 2 - 960) * s), y: r3(cy - 540 - ((b[1] + b[3]) / 2 - 540) * s), s: r3(s) }
  })
  // 4 · HTML
  let clips = '', js = ''
  escenas.forEach((e, i) => {
    const dur = r3(e.fin - e.ini)
    clips += `<div id="t${i}" class="clip titular" data-start="${r3(e.ini)}" data-duration="${dur}" data-track-index="2"><div class="kick">${String(i + 1).padStart(2, '0')} / ${String(escenas.length).padStart(2, '0')}</div><div class="big">${esc(e.titular)}</div></div>\n`
    js += i === 0
      ? `tl.fromTo('#t0 .big', { opacity: 1 }, { opacity: 1, duration: 0.01 }, 0);\n`
      : `tl.fromTo('#t${i} .big', { opacity: 0, y: 30, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, ease: 'power4.out' }, ${r3(e.ini)});\n`
    js += `tl.to('#t${i} .big', { opacity: 0, filter: 'blur(8px)', duration: 0.25, ease: 'power3.in' }, ${r3(e.fin - 0.3)});\n`
    const cam = camaras[i]
    js += `tl.to('#mundo', { x: ${cam.x}, y: ${cam.y}, scale: ${cam.s}, duration: ${i === 0 ? 0.01 : 1.3}, ease: 'power2.inOut' }, ${r3(i === 0 ? 0 : e.ini - 0.35)});\n`
    // subtítulos repartidos por largo dentro de la voz
    const fr = frases(e.voz), total = fr.reduce((s, x) => s + x.length, 0)
    let c = e.ini
    fr.forEach((x, j) => {
      const dd = e.d * (x.length / total)
      clips += `<div id="c${i}-${j}" class="clip cap" data-start="${r3(c)}" data-duration="${r3(dd + (j === fr.length - 1 ? Math.min(0.5, e.fin - e.ini - e.d) : 0))}" data-track-index="3"><span>${esc(x)}</span></div>\n`
      c += dd
    })
    for (const a of e.acciones || []) js += accion(a, e.ini + (a[a.length - 1] ?? 0) * e.d) + '\n'
  })
  js += `tl.to('#mundo', { scale: '+=0.02', duration: 1.4, ease: 'power1.inOut' }, ${r3(TOTAL - 1.5)});\n`
  const html = `<!doctype html>
<html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=1920, height=1080">
<script src="assets/gsap.min.js"></script>
<style>
@font-face { font-family: 'Anton'; src: url('assets/fonts/anton.woff2') format('woff2'); }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1920px; height: 1080px; overflow: hidden; background: ${C.noche}; }
#root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: radial-gradient(1200px 700px at 62% 58%, #121a26 0%, ${C.noche} 70%); }
#fondo, #cam, #velo { position: absolute; inset: 0; }
#mundo { width: 1920px; height: 1080px; }
#velo { background: radial-gradient(ellipse 1000px 380px at 0% 0%, rgba(7,9,13,.88) 0%, rgba(7,9,13,0) 100%), linear-gradient(0deg, rgba(7,9,13,.7) 0%, rgba(7,9,13,0) 16%); pointer-events: none; }
.titular { position: absolute; left: 192px; top: 104px; }
.kick { font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: 26px; letter-spacing: 6px; color: ${C.lima}; }
.big { font-family: 'Anton', sans-serif; font-size: 150px; line-height: 1; text-transform: uppercase; color: ${C.lava2}; text-shadow: 0 0 48px rgba(255,90,0,.45); margin-top: 6px; }
.cap { position: absolute; left: 0; right: 0; bottom: 64px; text-align: center; }
.cap span { display: inline-block; max-width: 1440px; font-family: 'Inter', sans-serif; font-weight: 700; font-size: 40px; line-height: 1.25; color: ${C.hielo}; background: rgba(7,9,13,.82); border: 2px solid rgba(255,90,0,.45); border-radius: 26px; padding: 14px 34px; }
#barra { position: absolute; left: 0; top: 0; width: 1920px; height: 10px; background: linear-gradient(90deg, #ff2a00, #ffc400); transform-origin: 0 50%; }
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
<div id="fondo" class="clip" data-start="0" data-duration="${TOTAL}" data-track-index="0"><svg width="1920" height="1080" viewBox="0 0 1920 1080">${topo()}</svg></div>
<div id="cam" class="clip" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-layout-allow-overflow><svg id="mundo" viewBox="0 0 1920 1080" width="1920" height="1080" style="overflow: visible">${svgMundo}</svg></div>
${clips}<div id="barra" class="clip" data-start="0" data-duration="${TOTAL}" data-track-index="6"></div>
<audio id="voz" class="clip" data-start="0" data-duration="${TOTAL}" data-track-index="7" data-volume="1" src="assets/voz.wav"></audio>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
tl.fromTo('#barra', { scaleX: 0 }, { scaleX: 1, duration: ${TOTAL}, ease: 'none' }, 0);
tl.fromTo('#mundo', { transformOrigin: '50% 50%' }, { transformOrigin: '50% 50%', duration: 0.01 }, 0);
${js}
window.__timelines['main'] = tl;
tl.seek(0);
</script>
</body></html>`
  writeFileSync(join(proy, 'index.html'), html)
  return { proy, TOTAL, escenas }
}

mkdirSync(TRABAJO, { recursive: true })
for (const v of VIDEOS.filter((x) => !pedidos.length || pedidos.includes(x.id))) {
  const { proy, TOTAL } = construir(v)
  let chk = ''
  try { chk = sh('npx', [...HF, 'check', '--json'], proy) } catch (e) { chk = (e.stdout || '') + (e.stderr || '') }
  const j = JSON.parse(chk.slice(chk.indexOf('{'), chk.lastIndexOf('\n}') + 2))
  const errores = (j.lint?.findings || []).filter((f) => f.severity === 'error')
  console.log(`${v.id}: ${TOTAL.toFixed(1)} s · check ${j.ok ? 'ok' : 'con errores'} (${errores.length})`)
  errores.forEach((f) => console.log('   ', f.code, f.message.slice(0, 160)))
  if (SIN_RENDER || errores.length) continue
  mkdirSync(SALIDA, { recursive: true })
  sh('npx', [...HF, 'render', '--quality', CALIDAD, '--output', join(SALIDA, `${v.id}.mp4`)], proy)
  console.log(`   → ${join(SALIDA, `${v.id}.mp4`)}`)
}
