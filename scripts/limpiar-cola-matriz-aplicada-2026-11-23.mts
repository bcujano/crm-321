// Limpieza de la cola de la matriz (orden 2 de dirección, 2026-11-23), aplicada por la sesión Líneas y ofertas con el «sí» de dirección del
// 23-nov. Igual que scripts/limpiar-cola-matriz-2026-11-23.mts (de CONTENIDO) y además: una pieza SIN HACER cuya palabra es palabra vieja de
// una oferta APROBADA de su marca pasa a la palabra nueva (TERRENO → PRECIO), en vez de quedarse sin palabra.
// Cancela con motivo las piezas YA HECHAS (por aprobar o pendientes) que piden comentar una palabra inventada o de otra marca, y el KIT de
// AiUDA que pasa del 40 % del día. A las piezas SIN HACER con palabra de una oferta no aprobada les quita la palabra (salen para Guardar).
// Respaldo en scripts/respaldos/ antes de escribir; escritura en lote con pausa (regla H). Las piezas de campaña (Black Friday) no se tocan.
// Uso: npx tsx scripts/limpiar-cola-matriz-aplicada-2026-11-23.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { listarRecursos, normalPalabra } = await import('../src/lib/marketing/recursos')
const aplicar = process.argv.includes('--aplicar')
const todos = await listarRecursos(db)
const IG: Record<string, string> = { '17841445688986577': '408e9218-163c-4845-9b30-d9fbf337d841', '17841412271290888': '434a1df5-96c0-4a5d-9203-6606fbf8557f', '17841401168631269': 'a08afc6b-f987-4275-9bf5-1e837824a2db' }
const AIUDA = '434a1df5-96c0-4a5d-9203-6606fbf8557f'
const { data } = await db.from('publicaciones_programadas').select('*').in('estado', ['por_generar', 'por_aprobar', 'pendiente']).limit(1000)
const piezas = ((data || []) as any[]).filter((p) => !p.parametros?.campana)
const marcaDe = (p: any) => p.parametros?.marca_id || IG[p.parametros?.cuenta_ig] || ''
// válida = palabra de la matriz de SU marca (principal o vieja), aunque la oferta esté en propuesta
const deSuMarca = (pal: string, marca: string) => todos.some((r) => r.marcas.includes(marca) && (r.palabra === pal || r.alias.map(normalPalabra).includes(pal)))
const aprobadaDe = (pal: string, marca: string) => todos.some((r) => r.estado === 'aprobado' && r.marcas.includes(marca) && r.palabra === pal)
const diaQ = (iso: string) => new Date(Date.parse(iso) - 5 * 3600e3).toISOString().slice(0, 10)

const cancelar: { id: string; motivo: string }[] = []
const quitar: string[] = []
const cambiar: { id: string; de: string; a: string; recurso: string }[] = []
// Oferta aprobada de su marca de la que esta palabra es palabra vieja
const nuevaDe = (pal: string, marca: string) => todos.find((r) => r.estado === 'aprobado' && r.marcas.includes(marca) && r.alias.map(normalPalabra).includes(pal))
for (const p of piezas) {
  const marca = marcaDe(p), hecha = p.estado !== 'por_generar'
  const pal = normalPalabra(p.parametros?.palabra_clave || (hecha ? '' : p.parametros?.palabra_asignada) || '')
  if (!pal) continue
  if (!hecha) { if (!aprobadaDe(pal, marca)) { const n = nuevaDe(pal, marca); if (n) cambiar.push({ id: p.id, de: pal, a: n.palabra, recurso: n.id }); else quitar.push(p.id) } continue }
  if (!deSuMarca(pal, marca)) cancelar.push({ id: p.id, motivo: todos.some((r) => r.palabra === pal || r.alias.map(normalPalabra).includes(pal))
    ? `Pide comentar «${pal}», que es oferta de otra marca (Líneas y ofertas, orden de dirección 2026-11-23).`
    : `Pide comentar «${pal}», que no está en Líneas y ofertas (palabra improvisada; orden de dirección 2026-11-23).` })
}
// KIT de AiUDA sobre el 40 % del día: se cancelan las últimas del día que pasan el tope
const porDia = new Map<string, any[]>()
for (const p of piezas.filter((x) => marcaDe(x) === AIUDA && x.estado !== 'por_generar')) porDia.set(diaQ(p.fecha_programada), [...(porDia.get(diaQ(p.fecha_programada)) || []), p])
for (const [, ps] of porDia) {
  const tope = Math.max(1, Math.floor(ps.length * 0.4))
  const kit = ps.filter((p) => normalPalabra(p.parametros?.palabra_clave) === 'KIT').sort((a, b) => a.fecha_programada.localeCompare(b.fecha_programada))
  for (const p of kit.slice(tope)) cancelar.push({ id: p.id, motivo: 'KIT pasa del 40 % de las piezas del día en AiUDA (orden de dirección 2026-11-23).' })
}
console.log(`Cancelar: ${cancelar.length} · Cambiar a la palabra nueva (sin hacer): ${cambiar.length} · Quitar palabra (sin hacer): ${quitar.length}`)
const cuenta = (xs: string[]) => Object.entries(xs.reduce((a: Record<string, number>, x) => ({ ...a, [x]: (a[x] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')
console.log('  cancelar por:', cuenta(cancelar.map((c) => normalPalabra(piezas.find((p) => p.id === c.id)?.parametros?.palabra_clave) + (c.motivo.startsWith('KIT') ? '(tope)' : ''))))
console.log('  cambiar:', cuenta(cambiar.map((c) => `${c.de}→${c.a}`)))
console.log('  quitar:', cuenta(quitar.map((id) => normalPalabra(piezas.find((p) => p.id === id)?.parametros?.palabra_asignada || piezas.find((p) => p.id === id)?.parametros?.palabra_clave))))
const porMarca = (ids: string[]) => cuenta(ids.map((id) => ({ '408e9218-163c-4845-9b30-d9fbf337d841': '321', 'a08afc6b-f987-4275-9bf5-1e837824a2db': 'Byron', [AIUDA]: 'AiUDA' } as Record<string, string>)[marcaDe(piezas.find((p) => p.id === id))] || 'otra'))
console.log('  por marca → cancelar:', porMarca(cancelar.map((c) => c.id)), '· cambiar:', porMarca(cambiar.map((c) => c.id)), '· quitar:', porMarca(quitar))
if (!aplicar) process.exit(0)

fs.mkdirSync('scripts/respaldos', { recursive: true })
const archivo = `scripts/respaldos/cola-matriz-aplicada-${Date.now()}.json`
fs.writeFileSync(archivo, JSON.stringify(piezas.filter((p) => cancelar.some((c) => c.id === p.id) || quitar.includes(p.id) || cambiar.some((c) => c.id === p.id)), null, 1))
console.log('respaldo:', archivo)
const ahora = new Date().toISOString()
for (let i = 0; i < cancelar.length; i += 10) {
  for (const c of cancelar.slice(i, i + 10)) await db.from('publicaciones_programadas').update({ estado: 'cancelado', error_mensaje: c.motivo, updated_at: ahora }).eq('id', c.id).in('estado', ['por_aprobar', 'pendiente'])
  await db.from('publicaciones_eventos').insert(cancelar.slice(i, i + 10).map((c) => ({ pieza_id: c.id, tipo: 'cancelada', actor: 'limpieza de la matriz', detalle: { motivo: c.motivo } })))
  await new Promise((r) => setTimeout(r, 800))
}
for (const id of quitar) {
  const p = piezas.find((x) => x.id === id)!
  const { palabra_asignada, palabras_permitidas, recurso_id, ...resto } = p.parametros
  await db.from('publicaciones_programadas').update({ parametros: { ...resto, intencion: 'guardar', sin_oferta_aprobada: true, ...(resto.estrategia ? { estrategia: { ...resto.estrategia, llamada: 'guardar' } } : {}) }, updated_at: ahora }).eq('id', id).eq('estado', 'por_generar')
  await new Promise((r) => setTimeout(r, 300))
}
for (const c of cambiar) {
  const p = piezas.find((x) => x.id === c.id)!
  const { palabras_permitidas, ...resto } = p.parametros
  await db.from('publicaciones_programadas').update({ parametros: { ...resto, palabra_asignada: c.a, recurso_id: c.recurso, palabra_anterior: c.de }, updated_at: ahora }).eq('id', c.id).eq('estado', 'por_generar')
  await new Promise((r) => setTimeout(r, 300))
}
console.log('hecho')
