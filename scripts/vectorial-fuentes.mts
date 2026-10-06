// Una pieza de cada fuente real (solo lectura): npx --yes tsx --env-file=.env.local scripts/vectorial-fuentes.mts
import fs from 'node:fs'
import { baseAnuncio, listarFuentes } from '../src/lib/marketing/base-anuncio'
import { aPng, componer } from '../src/lib/vectorial'

fs.mkdirSync('tmp-vectorial/fuentes', { recursive: true })
const todas = await listarFuentes()
const porTipo: Record<string, number> = {}
for (const x of todas) porTipo[x.fuente] = (porTipo[x.fuente] || 0) + 1
console.log('fuentes', porTipo)
const combos: [string, string, 'oferta' | 'lista', string][] = [['propiedad', 'corporativo', 'oferta', 'cuadrado'], ['airbnb', 'sereno', 'oferta', 'vertical'], ['catalogo', 'minimalista', 'oferta', 'cuadrado'], ['propiedad', 'lujo', 'lista', 'historia']]
for (const [fuente, estilo, plantilla, formato] of combos) {
  const item = todas.find((x) => x.fuente === fuente)
  if (!item) { console.log(fuente, 'sin datos'); continue }
  const b = await baseAnuncio(fuente, item.id)
  if (!b) { console.log(fuente, 'no cargó'); continue }
  const r = await componer({ plantilla, formato: formato as 'cuadrado', marca: b.marca, datos: b.datos, estilo })
  fs.writeFileSync(`tmp-vectorial/fuentes/${fuente}-${estilo}-${plantilla}-${formato}.png`, aPng(r.svg))
  console.log(fuente, '|', b.datos.titular, '|', b.datos.precio, '|', b.datos.etiqueta, '| fotos', b.fotos.length, '| avisos', r.avisos.join(' / ') || 'ninguno')
}
