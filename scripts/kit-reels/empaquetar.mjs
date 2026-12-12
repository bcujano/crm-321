// Empaqueta las dos versiones del kit «Reels Inmo IA» (kits/reels-inmo) en src/lib/kit-reels/archivos.ts, para que el servidor arme el ZIP
// al entregar sin leer el disco (en Vercel las rutas no ven la carpeta kits/). Correr después de cambiar cualquier archivo del kit:
//   node scripts/kit-reels/empaquetar.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const leer = (r) => readFileSync(`kits/reels-inmo/${r}`, 'utf8').replace(/\r\n/g, '\n')
// Los .txt van con fin de línea de Windows (el Bloc de notas viejo los muestra en una sola línea si no).
const txt = (s) => s.replace(/\n/g, '\r\n')
// El armador es un solo archivo: el estudio (compositor, captura, audio y director) va adentro (en el repo se cargan desde comun/).
const director = leer('comun/director.txt')
const inline = { director: `const DIRECTOR_TXT = ${JSON.stringify(director)}`, estudio: leer('comun/estudio.js'), captura: leer('comun/captura.js'), audio: leer('comun/audio.js') }
let armador = leer('a/Abrir aqui.html')
for (const [clave, codigo] of Object.entries(inline)) {
  const etiqueta = `<script data-${clave} src="../comun/${clave === 'director' ? 'director.js' : clave + '.js'}"></script>`
  if (!armador.includes(etiqueta)) throw new Error(`El armador no carga «${clave}» con la etiqueta esperada`)
  armador = armador.replace(etiqueta, () => `<script>\n${codigo.replace(/<\/script>/gi, '<\\/script>')}\n</script>`)
}
const A = {
  'Reels Inmo IA/Abrir aqui.html': armador,
  'Reels Inmo IA/1 - Pedido para tu Claude (por si lo quieres usar a mano).txt': txt(director.replace('[[DURACION]]', '40').replace('[[ESCENAS]]', '12 y 20').replace('[[VOCES]]', 'Kore, Leda, Aoede, Zephyr (mujer) · Puck, Charon, Fenrir, Orus (hombre)')),
  'Reels Inmo IA/2 - Guia en 5 pasos.txt': txt(leer('a/guia.txt')),
  'Reels Inmo IA/Licencia.txt': txt(leer('comun/licencia.txt')),
}
const B0 = 'Reels Inmo IA (Claude Code)/'
const B = {
  [B0 + 'LEEME.txt']: txt(leer('b/LEEME.txt')),
  [B0 + 'reels-inmo/SKILL.md']: leer('b/reels-inmo/SKILL.md'),
  [B0 + 'reels-inmo/scripts/armar_estudio.py']: leer('b/reels-inmo/scripts/armar_estudio.py'),
  [B0 + 'reels-inmo/scripts/estudio_audio.py']: leer('b/reels-inmo/scripts/estudio_audio.py'),
  [B0 + 'reels-inmo/scripts/armar_reel.py']: leer('b/reels-inmo/scripts/armar_reel.py'),
  [B0 + 'reels-inmo/plantilla/estudio.html']: leer('b/reels-inmo/plantilla/estudio.html'),
  [B0 + 'reels-inmo/plantilla/estudio.js']: leer('comun/estudio.js'),
  [B0 + 'reels-inmo/plantilla/director.txt']: director,
  [B0 + 'reels-inmo/Licencia.txt']: txt(leer('comun/licencia.txt')),
}
const salida = `// GENERADO por scripts/kit-reels/empaquetar.mjs desde kits/reels-inmo. No editar a mano: editar el kit y volver a correr el script.
/* eslint-disable */
export const KIT_A: Record<string, string> = ${JSON.stringify(A, null, 1)}
export const KIT_B: Record<string, string> = ${JSON.stringify(B, null, 1)}
`
writeFileSync('src/lib/kit-reels/archivos.ts', salida)
console.log(`src/lib/kit-reels/archivos.ts · A: ${Object.keys(A).length} archivos · B: ${Object.keys(B).length} archivos · ${(salida.length / 1024).toFixed(0)} KB`)
