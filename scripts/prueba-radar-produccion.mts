// Prueba sin escribir nada: qué ideas del Radar tomaría la producción continua por marca, y los enlaces propios de los regalos.
//   npx tsx scripts/prueba-radar-produccion.mts
import fs from 'fs'
for (const l of fs.readFileSync(fs.existsSync('.env.local') ? '.env.local' : 'C:/dev/crm-321/.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const { ideasRadarDeMarca, ideasRadarUsadas, siguienteIdeaRadar, textoIdeaRadar } = await import('../src/lib/marketing/radar-produccion.ts')
const { enlacePropio, sinEnlacesDelProveedor } = await import('../src/lib/enlace-propio.ts')
const { fechaCercana } = await import('../src/lib/marketing/produccion-continua.ts')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const usadas = await ideasRadarUsadas(db)
console.log('Ideas del Radar ya usadas:', usadas.size)
for (const marca of ['321 Soluciones Inmobiliarias', 'Byron Cujano', 'AiUDA Academy']) {
  const ideas = await ideasRadarDeMarca(db, marca)
  const reel = siguienteIdeaRadar(ideas, 'reel', usadas), car = siguienteIdeaRadar(ideas, 'carrusel', usadas)
  console.log(`\n## ${marca}: ${ideas.length} ideas (${ideas.filter((i) => i.comprobada).length} comprobadas, ${ideas.filter((i) => i.origen === 'manual' && i.tipo !== 'tema').length} de referentes agregados a mano)`)
  if (reel) console.log('  reel →', textoIdeaRadar(reel).slice(0, 330))
  if (car) console.log('  carrusel →', `@${car.usuario} ${car.formato} ${(car.veces ?? 0).toFixed(1)}×`)
}
const base = process.env.NEXT_PUBLIC_SUPABASE_URL
console.log('\nEnlaces:')
console.log(' ', enlacePropio(`${base}/storage/v1/object/public/academy-medios/regalos/descargas/aiuda/cotizador-aiuda.xlsx`, 'academy'))
console.log(' ', sinEnlacesDelProveedor(`Aquí tienes tu regalo: ${base}/storage/v1/object/public/academy-medios/ebooks/estudio/x/pdf.pdf\n\n¿Te sirve?`))
console.log('  logo (no permitido, queda igual):', enlacePropio(`${base}/storage/v1/object/public/academy-medios/marca/logo.png`).includes('supabase.co'))
const f = [{ fecha: '2026-11-27', nombre: 'Black Friday', antes: 14 }]
console.log('\nFecha cercana 2026-11-26:', JSON.stringify(fechaCercana(f, '2026-11-26', 1)), '| 2026-11-20 turno 3:', JSON.stringify(fechaCercana(f, '2026-11-20', 3)), '| turno 4:', fechaCercana(f, '2026-11-20', 4))
