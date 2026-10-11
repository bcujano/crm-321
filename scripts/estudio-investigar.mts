import fs from 'node:fs'
import { investigarCapitulo } from '../src/lib/ebook/estudio/ia'
const fila = JSON.parse(fs.readFileSync('tmp-ebook/estudio-prueba.json', 'utf8'))
for (const i of [1, 2]) { const r = await investigarCapitulo(fila.brief, fila.esquema, i); console.log('CAP', i + 1, fila.esquema.capitulos[i].dato_a_buscar, '\n', JSON.stringify(r.hechos, null, 1), 'costo', r.costo_usd) }
