// Empaqueta las dos versiones del kit «Reels Inmo IA» (kits/reels-inmo) en src/lib/kit-reels/archivos.ts, para que el servidor arme el ZIP
// al entregar sin leer el disco (en Vercel las rutas no ven la carpeta kits/). Correr después de cambiar cualquier archivo del kit:
//   node scripts/kit-reels/empaquetar.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const leer = (r) => readFileSync(`kits/reels-inmo/${r}`, 'utf8').replace(/\r\n/g, '\n')
// Los .txt van con fin de línea de Windows (el Bloc de notas viejo los muestra en una sola línea si no).
const txt = (s) => s.replace(/\n/g, '\r\n')
// El armador es un solo archivo: el motor de motion graphics va adentro (en el repo se carga desde comun/motor.js).
const motor = leer('comun/motor.js')
const etiqueta = '<script data-motor src="../comun/motor.js"></script>'
const armador = leer('a/Abrir aqui.html')
if (!armador.includes(etiqueta)) throw new Error('El armador no carga el motor con la etiqueta esperada')
const A = {
  'Reels Inmo IA/Abrir aqui.html': armador.replace(etiqueta, () => `<script>\n${motor}\n</script>`),
  'Reels Inmo IA/1 - Instrucciones para tu IA.txt': txt(leer('comun/guionista.md')),
  'Reels Inmo IA/2 - Guia en 5 pasos.txt': txt(leer('a/guia.txt')),
  'Reels Inmo IA/Licencia.txt': txt(leer('comun/licencia.txt')),
}
const B = {
  'Reels Inmo IA (Claude Code)/LEEME.txt': txt(leer('b/LEEME.txt')),
  'Reels Inmo IA (Claude Code)/reels-inmo/SKILL.md': leer('b/reels-inmo/SKILL.md'),
  'Reels Inmo IA (Claude Code)/reels-inmo/guionista.md': leer('comun/guionista.md'),
  'Reels Inmo IA (Claude Code)/reels-inmo/scripts/armar_reel.py': leer('b/reels-inmo/scripts/armar_reel.py'),
  'Reels Inmo IA (Claude Code)/reels-inmo/scripts/armar_motion.py': leer('b/reels-inmo/scripts/armar_motion.py'),
  'Reels Inmo IA (Claude Code)/reels-inmo/plantilla/index.html': leer('b/reels-inmo/plantilla/index.html'),
  'Reels Inmo IA (Claude Code)/reels-inmo/plantilla/motor.js': motor,
  'Reels Inmo IA (Claude Code)/reels-inmo/Licencia.txt': txt(leer('comun/licencia.txt')),
}
const salida = `// GENERADO por scripts/kit-reels/empaquetar.mjs desde kits/reels-inmo. No editar a mano: editar el kit y volver a correr el script.
/* eslint-disable */
export const KIT_A: Record<string, string> = ${JSON.stringify(A, null, 1)}
export const KIT_B: Record<string, string> = ${JSON.stringify(B, null, 1)}
`
writeFileSync('src/lib/kit-reels/archivos.ts', salida)
console.log(`src/lib/kit-reels/archivos.ts · A: ${Object.keys(A).length} archivos · B: ${Object.keys(B).length} archivos · ${(salida.length / 1024).toFixed(0)} KB`)
