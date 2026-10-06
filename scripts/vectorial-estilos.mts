// Una pieza del Taller en cada uno de los 10 estilos de las landings: npx --yes tsx --env-file=.env.local scripts/vectorial-estilos.mts [plantilla] [formato]
import fs from 'node:fs'
import { baseAnuncioDeCurso } from '../src/lib/academy/anuncio-vectorial'
import { aPng, componer, ESTILOS, type FormatoId, type PlantillaId } from '../src/lib/vectorial'

const plantilla = (process.argv[2] || 'oferta') as PlantillaId, formato = (process.argv[3] || 'cuadrado') as FormatoId
fs.mkdirSync('tmp-vectorial/estilos', { recursive: true })
const b = await baseAnuncioDeCurso('aa741880-35ca-44bb-a6cd-bfe967b24a0c')
if (!b) throw new Error('sin curso')
const datos = { ...b.datos, puntos: ['Prompts listos para tu negocio', 'Automatiza respuestas a clientes', 'Cotizaciones en minutos', 'Te llevas todo el material'], cifra: '14 h', cifra_texto: 'a la semana se pierden en tareas que la IA hace en minutos', fuente_dato: 'Dato de ejemplo' }
for (const id of Object.keys(ESTILOS)) {
  const r = await componer({ plantilla, formato, marca: b.marca, datos, estilo: id })
  fs.writeFileSync(`tmp-vectorial/estilos/${plantilla}-${formato}-${id}.png`, aPng(r.svg))
  console.log(id, r.avisos.join('|') || 'ok')
}
