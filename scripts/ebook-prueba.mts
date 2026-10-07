// Genera los ebooks del Taller en local (sin subir a Storage): npx --yes tsx --env-file=.env.local scripts/ebook-prueba.mts [1|2|3|4] [estilo] [--cache]
// Niveles 2–4 gastan IA (≈ $0,004 el 2; el 3 y el 4 se muestran al correr). Con --cache reutiliza la redacción guardada en tmp-ebook/ y no gasta nada.
import fs from 'node:fs'
import { armarBasico, cargarBase } from '../src/lib/ebook/contenido'
import { estimar, redactar } from '../src/lib/ebook/redactar'
import { maquetar } from '../src/lib/ebook'
import type { ContenidoEbook, NivelEbook } from '../src/lib/ebook/tipos'

const nivel = Number(process.argv[2] || 1) as NivelEbook, estilo = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'editorial'
const usarCache = process.argv.includes('--cache')
const base = await cargarBase(process.env.CURSO_ID || 'aa741880-35ca-44bb-a6cd-bfe967b24a0c')
if (!base) throw new Error('sin curso')
fs.mkdirSync('tmp-ebook', { recursive: true })
const archivoCache = `tmp-ebook/contenido-n${nivel}.json`
let c: ContenidoEbook = armarBasico(base)
console.log('capítulos', c.capitulos.length, '| estimación IA', JSON.stringify(estimar(c, nivel)))
if (nivel >= 2) {
  if (usarCache && fs.existsSync(archivoCache)) { c = { ...(JSON.parse(fs.readFileSync(archivoCache, 'utf8')) as ContenidoEbook), base }; console.log('redacción del caché (sin gasto)') }
  else { c = await redactar(c, { nivel }); fs.writeFileSync(archivoCache, JSON.stringify(c)); console.log('IA lista · intro', c.introduccion?.length, 'caracteres') }
}
const r = await maquetar(c, nivel, estilo)
console.log('portada avisos', r.avisos)
for (const a of r.archivos) { const f = `tmp-ebook/ebook-n${nivel}-${estilo}-${a.clave}.${a.ext}`; fs.writeFileSync(f, a.buffer); console.log(a.clave, Math.round(a.buffer.length / 1024), 'KB →', f) }
console.log('páginas del PDF de lectura:', r.paginas)
