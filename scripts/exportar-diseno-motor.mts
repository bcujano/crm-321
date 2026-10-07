// Escribe la skill de diseño del motor de contenido (postpro-321) a partir de la ÚNICA fuente de reglas (`lib/vectorial/conocimiento.ts`).
//   npx --yes tsx scripts/exportar-diseno-motor.mts [ruta a postpro-321, por defecto C:/dev/postpro-321]
// Después: commit y push en postpro-321 (Railway despliega solo al subir a main).
import fs from 'node:fs'
import path from 'node:path'
import { REGLAS_DISENO } from '../src/lib/vectorial/conocimiento'

const destino = path.join(process.argv[2] || 'C:/dev/postpro-321', 'motor', 'skills', 'diseno-piezas.md')
const md = `# Diseño de piezas (portada, titulares y botón)

> Generada desde \`crm-321/src/lib/vectorial/conocimiento.ts\` con \`scripts/exportar-diseno-motor.mts\`. No la edites aquí: cambia la fuente y vuelve a exportar.

Aplica estas reglas a lo que escribes para la pieza (portada_etiqueta, portada_titulo, portada_subtitulo, cierre_frase, titulares y botones):

${REGLAS_DISENO.map((r, i) => `${i + 1}. **${r.regla}** _(${r.porque})_`).join('\n')}

Tú solo redactas textos cortos. Los precios, fechas, cupos y porcentajes los pone el sistema desde la base de datos.
`
fs.writeFileSync(destino, md, 'utf8')
console.log('escrito', destino, md.length, 'caracteres')
