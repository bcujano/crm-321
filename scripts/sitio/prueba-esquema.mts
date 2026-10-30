// Prueba del esquema del sitio: la semilla del SQL 093 pasa por la limpieza sin perder nada, lo ajeno se descarta y «qué falta» cuenta bien.
// Uso: npx --yes tsx scripts/sitio/prueba-esquema.mts
import { readFileSync } from 'fs'
import { limpiarContenido, queFalta } from '../../src/lib/sitio/esquema'

const semilla = JSON.parse(readFileSync(new URL('./semilla.json', import.meta.url), 'utf8'))
let ok = 0, mal = 0
const ver = (n: string, c: boolean, extra = '') => { if (c) ok++; else mal++; console.log(c ? 'OK ' : 'MAL', n, extra) }
const orden = (x: unknown): unknown => Array.isArray(x) ? x.map(orden) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, orden((x as Record<string, unknown>)[k])])) : x

const limpio = limpiarContenido(semilla)
const a = JSON.stringify(orden(semilla)), b = JSON.stringify(orden(limpio))
ver('la semilla sobrevive a la limpieza sin cambios', a === b)
if (a !== b) for (const k of Object.keys(semilla)) if (JSON.stringify(orden(semilla[k])) !== JSON.stringify(orden(limpio[k]))) console.log('   difiere:', k, '\n   antes', JSON.stringify(orden(semilla[k])).slice(0, 300), '\n   luego', JSON.stringify(orden(limpio[k])).slice(0, 300))

const sucio = limpiarContenido({ ...semilla, ajeno: { x: 1 }, marca: { ...semilla.marca, inyectado: '<script>' }, proyectos: { items: [{ nombre: 'X', foto: 'javascript:alert(1)' }] } })
ver('descarta apartados ajenos', !('ajeno' in sucio))
ver('descarta campos ajenos', !('inyectado' in (sucio.marca || {})))
ver('rechaza enlaces que no son https', !(sucio.proyectos?.items as Record<string, unknown>[])[0].foto)

const f = queFalta(limpio)
ver('sin landings publicadas no pide cifras', !f.some((x) => x.donde.startsWith('Landing')))
const conLanding = structuredClone(semilla); conLanding.negocios.items[0].landing_publicada = true
ver('landing de flipping publicada pide sus 4 cifras', queFalta(limpiarContenido(conLanding)).filter((x) => x.donde === 'Landing «Flipping»').length === 4)
ver('cuenta los 12 roles sin foto', f.some((x) => x.que.startsWith('12 de 12 roles')))

console.log(`\n${ok}/${ok + mal}`)
process.exit(mal ? 1 : 0)
