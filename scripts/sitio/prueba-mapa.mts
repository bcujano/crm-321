// Prueba del mapa de enlaces con los datos reales (solo lee): nodos, enlaces y lecturas.
// Uso: npx --yes tsx --env-file=.env.local scripts/sitio/prueba-mapa.mts
import { construirMapa } from '../../src/lib/sitio/mapa'
import { lecturasMapa } from '../../src/lib/lecturas-sitio'
const m = await construirMapa(process.env.SITIO_EMPRESA_ID || '00000000-0000-0000-0000-000000000321')
let ok = 0, mal = 0
const ver = (n: string, c: boolean, x = '') => { c ? ok++ : mal++; console.log(c ? 'OK ' : 'MAL', n, x) }
const ids = new Set(m.nodos.map((n) => n.id))
ver('nodos con id único', ids.size === m.nodos.length, `${m.nodos.length} nodos`)
ver('todo enlace une nodos que existen', m.enlaces.every((e) => ids.has(e.de) && ids.has(e.a)), `${m.enlaces.length} enlaces`)
ver('el sitio enlaza a Cargotectura', m.enlaces.some((e) => e.de === 'sitio' && e.a === 'cargotectura'))
ver('el sitio lleva a WhatsApp de 321', m.enlaces.some((e) => e.de === 'sitio' && e.a === 'wa_redes'))
const cursos = m.nodos.find((n) => n.id === 'academy')
ver('los cursos publicados vienen de la base', !!cursos?.items?.length, `${cursos?.items?.length} cursos`)
for (const n of m.nodos) console.log('   ', n.columna.padEnd(7), n.marca.padEnd(16), n.nombre, '→', m.enlaces.filter((e) => e.de === n.id).map((e) => e.a).join(', ') || '—')
for (const l of lecturasMapa(m)) console.log('   LECTURA', l.tono, '·', l.titulo, '·', l.texto)
console.log(`${ok}/${ok + mal}`)
process.exit(mal ? 1 : 0)
