// Genera piezas con los datos REALES del Taller de Prompting (solo lectura de la base): npx --yes tsx --env-file=.env.local scripts/vectorial-curso.mts [carpeta]
import fs from 'node:fs'
import { baseAnuncioDeCurso } from '../src/lib/academy/anuncio-vectorial'
import { aPng, componer } from '../src/lib/vectorial'

const salida = process.argv[2] || 'tmp-vectorial'
fs.mkdirSync(salida, { recursive: true })
const b = await baseAnuncioDeCurso('aa741880-35ca-44bb-a6cd-bfe967b24a0c')
if (!b) throw new Error('curso no encontrado')
console.log(JSON.stringify({ marca: b.marca, datos: { ...b.datos, foto_url: b.datos.foto_url?.slice(0, 60) }, cuenta: b.cuenta }, null, 1))
for (const [plantilla, formato] of [['oferta', 'cuadrado'], ['oferta', 'historia'], ['oferta', 'vertical']] as const) {
  const r = await componer({ plantilla, formato, marca: b.marca, datos: b.datos })
  fs.writeFileSync(`${salida}/curso-${plantilla}-${formato}.png`, aPng(r.svg))
  console.log(plantilla, formato, r.avisos)
}
if (b.cuenta) {
  const r = await componer({ plantilla: 'cifra', formato: 'cuadrado', marca: b.marca, datos: { ...b.datos, titular: 'Taller de Prompting', cifra: b.cuenta.cifra, cifra_texto: b.cuenta.texto, fuente_dato: b.cuenta.fuente } })
  fs.writeFileSync(`${salida}/curso-cuenta.png`, aPng(r.svg))
}
