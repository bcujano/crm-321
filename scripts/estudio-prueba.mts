// Prueba local del Estudio de ebooks con IA real (no guarda en la base ni sube a Storage): npx --yes tsx --env-file=.env.local scripts/estudio-prueba.mts
// Gasta IA (≈ $0,10 a $0,25). Escribe tmp-ebook/estudio-prueba.pdf y tmp-ebook/estudio-prueba.json.
import fs from 'node:fs'
import { BRIEF_VACIO, type CapituloLibro, type Hecho } from '../src/lib/ebook/estudio/tipos'
import { investigarCapitulo, planificar, redactarCapitulo, redactarExtras } from '../src/lib/ebook/estudio/ia'
import { vistaPrevia } from '../src/lib/ebook/estudio/servicio'

const brief = { ...BRIEF_VACIO, tema: 'Construir una casa con contenedores marítimos en Ecuador: cómo decidir bien antes de gastar', publico: 'familias y emprendedores ecuatorianos que piensan construir con contenedores', promesa: 'Sabrás qué preguntar, qué presupuestar y qué errores evitar antes de contratar', nivel: 3 as const, capitulos: 4, autor_nombre: 'Byron Cujano', autor_titulo: 'Fundador de 321 Soluciones Inmobiliarias', estilo: 'editorial', datos_propios: process.env.DATOS || '' }
fs.mkdirSync('tmp-ebook', { recursive: true })
const p = await planificar(brief); console.log('ESQUEMA', JSON.stringify(p.esquema, null, 1).slice(0, 1800), '\ncosto', p.costo_usd)
let hechos: Hecho[] = []
const r = await investigarCapitulo(brief, p.esquema, 0); console.log('HECHOS cap 1:', JSON.stringify(r.hechos, null, 1), 'costo', r.costo_usd)
hechos = r.hechos.map((h, k) => ({ ...h, id: `0-${k}`, aprobado: true }))
const caps: CapituloLibro[] = []
for (let i = 0; i < p.esquema.capitulos.length; i++) { const c = await redactarCapitulo(brief, p.esquema, i, hechos); caps.push(c.capitulo); console.log('cap', i + 1, c.capitulo.bloques.map((b) => b.t).join(','), 'costo', c.costo_usd) }
const ex = await redactarExtras(brief, p.esquema, caps); console.log('extras', ex.costo_usd)
const fila = { id: 'prueba', created_at: '', updated_at: '', estado: 'listo', titulo: p.esquema.titulo, brief, esquema: p.esquema, hechos, capitulos: caps, extras: ex.extras, costo_ia_usd: 0, archivos: [], paginas: null } as never
fs.writeFileSync('tmp-ebook/estudio-prueba.json', JSON.stringify(fila, null, 1))
const v = await vistaPrevia(fila); fs.writeFileSync('tmp-ebook/estudio-prueba.pdf', v.buffer); console.log('PDF páginas', v.paginas, v.avisos)
