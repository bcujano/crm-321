// Genera los ebooks del Taller en local (sin subir a Storage): npx --yes tsx --env-file=.env.local scripts/ebook-prueba.mts [1|2] [estilo]
import fs from 'node:fs'
import { armarBasico, cargarBase } from '../src/lib/ebook/contenido'
import { estimar, redactar } from '../src/lib/ebook/redactar'
import { renderPdf } from '../src/lib/ebook/pdf'
import { componer } from '../src/lib/vectorial'
import { ESTILOS } from '../src/lib/vectorial/estilos'
import { getMarca } from '../src/lib/academy/servidor'

const nivel = Number(process.argv[2] || 1) as 1 | 2, estilo = process.argv[3] || 'editorial'
const base = await cargarBase('aa741880-35ca-44bb-a6cd-bfe967b24a0c')
if (!base) throw new Error('sin curso')
let c = armarBasico(base)
console.log('capítulos', c.capitulos.length, '| estimación IA', JSON.stringify(estimar(c)))
if (nivel >= 2) { c = await redactar(c, {}); console.log('IA lista · intro', c.introduccion?.length, 'caracteres') }
const m = await getMarca()
const portada = await componer({ plantilla: nivel >= 2 && base.foto ? 'portada' : 'titular', formato: 'ebook', estilo,
  marca: { nombre: m.nombre, fondo: m.color_primario, texto: '#ffffff', acento: m.color_acento, tipografia: 'inter', logo_url: m.logo_blanco_url || undefined, logo_oscuro_url: m.logo_url || undefined },
  datos: { titular: base.titulo, subtitulo: base.subtitulo, etiqueta: nivel >= 2 ? 'Guía práctica' : 'Guía', lugar: base.autor.nombre, foto_url: nivel >= 2 ? base.foto : undefined, foco: 'arriba' } })
console.log('portada avisos', portada.avisos)
const { buffer, paginas } = await renderPdf(c, { nivel, look: ESTILOS[estilo], portadaSvg: portada.svg })
fs.mkdirSync('tmp-ebook', { recursive: true })
fs.writeFileSync(`tmp-ebook/ebook-n${nivel}-${estilo}.pdf`, buffer)
console.log('PDF', Math.round(buffer.length / 1024), 'KB,', paginas, 'páginas')
