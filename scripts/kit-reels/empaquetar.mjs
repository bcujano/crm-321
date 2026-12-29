// Empaqueta las dos versiones del kit «Reels Inmo IA» (kits/reels-inmo) en src/lib/kit-reels/archivos.ts, para que el servidor arme el ZIP
// al entregar sin leer el disco (en Vercel las rutas no ven la carpeta kits/). Correr después de cambiar cualquier archivo del kit:
//   node scripts/kit-reels/empaquetar.mjs
//  · A  = armador (Abrir aqui.html + puente local + skill instaladora)
//  · B  = carpeta-skill «Reels Inmo Estudio» (SKILL.md/AGENTS.md, método, estilos, ejemplos y scripts)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'

const K = 'kits/reels-inmo'
const leer = (r) => readFileSync(`${K}/${r}`, 'utf8').replace(/\r\n/g, '\n')
// Los .txt y .bat van con fin de línea de Windows (el Bloc de notas viejo los muestra en una sola línea si no).
const txt = (s) => s.replace(/\n/g, '\r\n')
const listar = (dir) => readdirSync(`${K}/${dir}`).flatMap((n) => (statSync(`${K}/${dir}/${n}`).isDirectory() ? listar(`${dir}/${n}`) : [`${dir}/${n}`]))

// ───── lo que el armador lleva adentro (el método, el estilo, el ejemplo): un solo archivo, sin cargar nada de otra carpeta ─────
const ESTILOS_INFO = {
  'recibo-que-se-va': { nombre: 'El recibo que se va', para: 'Arriendo contra casa propia: el recibo se multiplica y se vuelve casa. Para vender a quien hoy arrienda.' },
  'plano-que-se-dibuja': { nombre: 'El plano que se dibuja', para: 'Cianotipo que se traza, ambiente por ambiente, con fotos de prueba. Para departamentos y casas con buena distribución.' },
  'recorrido-con-cifras': { nombre: 'Recorrido con cifras', para: 'Tus fotos a pantalla completa con cifras que aterrizan. El reel rápido de un listado con buenas fotos.' },
  'la-cuenta-clara': { nombre: 'La cuenta clara', para: 'Barras y contadores que arman una cuenta de inversión o renta, calculada con tus datos.' },
}
const estilos = Object.fromEntries(Object.entries(ESTILOS_INFO).map(([id, i]) => [id, { ...i, md: leer(`comun/estilos/${id}/ESTILO.md`) }]))
// El ejemplo que va en el pedido a Claude: la composición sin los subtítulos (los agrega el armador sincronizados con la voz).
const ejemplo = leer('skill/ejemplos/recibo-que-se-va/index.html')
  .replace(/<div id="caps">[\s\S]*?<\/div>\n<\/div>\n/, '</div>\n')
  .replace(/^tl\.(?:set|fromTo|to)\("#c\d+(?:w\d+)?".*\n/gm, '')
  .replace(/\s*#caps\{[^}]*\}[\s\S]*?\.cw\{[^}]*\}/, '')
const embed = `const ESTILOS = ${JSON.stringify(estilos)}\nconst METODO = ${JSON.stringify(leer('comun/metodo.md'))}\nconst BLOQUES = ${JSON.stringify(leer('comun/bloques.md'))}\nconst EJEMPLO = ${JSON.stringify(ejemplo)}`
const inline = { embed, captura: leer('comun/captura.js'), audio: leer('comun/audio.js') }
let armador = leer('armador/Abrir aqui.html')
for (const [clave, codigo] of Object.entries(inline)) {
  const etiqueta = `<script data-${clave} src="../comun/${clave}.js"></script>`
  if (!armador.includes(etiqueta)) throw new Error(`El armador no carga «${clave}» con la etiqueta esperada`)
  armador = armador.replace(etiqueta, () => `<script>\n${codigo.replace(/<\/script>/gi, '<\\/script>')}\n</script>`)
}

const A0 = 'Reels Inmo Armador/'
const A = {
  [A0 + 'Abrir aqui.html']: armador,
  [A0 + 'servidor.py']: leer('armador/servidor.py'),
  [A0 + 'Iniciar.bat']: txt(leer('armador/Iniciar.bat')),
  [A0 + 'Iniciar.command']: leer('armador/Iniciar.command'),
  [A0 + 'LEEME.txt']: txt(leer('armador/LEEME.txt')),
  [A0 + 'Licencia.txt']: txt(leer('comun/licencia.txt')),
  [A0 + 'instalar-armador/SKILL.md']: leer('armador/instalar-armador/SKILL.md'),
  [A0 + 'instalar-armador/AGENTS.md']: leer('armador/instalar-armador/AGENTS.md'),
  [A0 + 'Bonos/30 ideas de reel.md']: leer('comun/bonos/30-ideas-de-reel.md'),
  [A0 + 'Bonos/Lista antes de publicar.md']: leer('comun/bonos/lista-antes-de-publicar.md'),
}

const B0 = 'Reels Inmo Estudio/reels-inmo-estudio/'
const B = {
  'Reels Inmo Estudio/LEEME.txt': txt(leer('skill/LEEME.txt')),
  [B0 + 'SKILL.md']: leer('skill/SKILL.md'),
  [B0 + 'AGENTS.md']: leer('skill/AGENTS.md'),
  [B0 + 'marca.json']: leer('skill/marca.json'),
  [B0 + 'pedido.md']: leer('skill/pedido.md'),
  [B0 + 'NOTICE.txt']: txt(leer('skill/NOTICE.txt')),
  [B0 + 'Licencia.txt']: txt(leer('comun/licencia.txt')),
  'Reels Inmo Estudio/Bonos/30 ideas de reel.md': leer('comun/bonos/30-ideas-de-reel.md'),
  'Reels Inmo Estudio/Bonos/Lista antes de publicar.md': leer('comun/bonos/lista-antes-de-publicar.md'),
}
for (const f of ['scripts', 'ejemplos'].flatMap((d) => listar(`skill/${d}`))) B[B0 + f.replace(/^skill\//, '')] = leer(f)
// El método y los estilos viven una sola vez (comun/) y se copian a las dos versiones.
for (const f of ['metodo.md', 'bloques.md']) B[B0 + `referencias/${f}`] = leer(`comun/${f}`)
for (const id of Object.keys(ESTILOS_INFO)) B[B0 + `estilos/${id}/ESTILO.md`] = leer(`comun/estilos/${id}/ESTILO.md`)

const salida = `// GENERADO por scripts/kit-reels/empaquetar.mjs desde kits/reels-inmo. No editar a mano: editar el kit y volver a correr el script.
/* eslint-disable */
export const KIT_A: Record<string, string> = ${JSON.stringify(A, null, 1)}
export const KIT_B: Record<string, string> = ${JSON.stringify(B, null, 1)}
`
writeFileSync('src/lib/kit-reels/archivos.ts', salida)
console.log(`src/lib/kit-reels/archivos.ts · A: ${Object.keys(A).length} archivos · B: ${Object.keys(B).length} archivos · ${(salida.length / 1024).toFixed(0)} KB`)
