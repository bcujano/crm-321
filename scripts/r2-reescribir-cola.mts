// Reescribe a Cloudflare R2 las direcciones de Supabase Storage de la cola de publicaciones (2026-11-13, orden de Byron: «migra a R2 como
// te pidió la sesión de servidores»). Cada dirección se cambia solo si su copia en R2 responde 200 (misma ruta `<bucket>/<ruta>`).
// Cambia media_urls, parametros y generacion (portadas, hojas…). Escribe en lotes con pausa (regla H).
// Uso: npx tsx scripts/r2-reescribir-cola.mts [--estados=pendiente,por_aprobar] [--aplicar]   (sin --aplicar solo cuenta)
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const SB = `${process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, '')}/storage/v1/object/public/`
const R2 = process.env.R2_PUBLIC_URL!.replace(/\/$/, '') + '/'
const aplicar = process.argv.includes('--aplicar')
const estados = (process.argv.find((a) => a.startsWith('--estados='))?.split('=')[1] || 'pendiente,por_aprobar').split(',')
const patron = new RegExp(SB.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^"\\s?#)]*[^"\\s?#).,;:]', 'g')

// Subida a R2 con firma S3 v4 (sin librerías nuevas). Llave `<bucket>/<ruta>`; devuelve la dirección pública comprobada con 200.
import { createHash, createHmac } from 'crypto'
async function subirR2(llave: string, datos: Buffer, tipo: string): Promise<string> {
  const e = process.env, endpoint = e.R2_ENDPOINT!.replace(/\/$/, ''), host = new URL(endpoint).host
  const camino = `/${e.R2_BUCKET}/` + llave.split('/').map(encodeURIComponent).join('/')
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), fecha = ahora.slice(0, 8)
  const carga = createHash('sha256').update(datos).digest('hex')
  const cab: Record<string, string> = { 'content-type': tipo, host, 'x-amz-content-sha256': carga, 'x-amz-date': ahora }
  const firmadas = Object.keys(cab).sort().join(';')
  const canonica = ['PUT', camino, '', Object.keys(cab).sort().map((k) => `${k}:${cab[k]}\n`).join(''), firmadas, carga].join('\n')
  const alcance = `${fecha}/auto/s3/aws4_request`
  const texto = ['AWS4-HMAC-SHA256', ahora, alcance, createHash('sha256').update(canonica).digest('hex')].join('\n')
  const h = (k: Buffer | string, t: string) => createHmac('sha256', k).update(t).digest()
  const k = h(h(h(h('AWS4' + e.R2_SECRET_ACCESS_KEY, fecha), 'auto'), 's3'), 'aws4_request')
  const firma = createHmac('sha256', k).update(texto).digest('hex')
  const { host: _h, ...resto } = cab
  const r = await fetch(endpoint + camino, { method: 'PUT', body: new Uint8Array(datos), headers: { ...resto, Authorization: `AWS4-HMAC-SHA256 Credential=${e.R2_ACCESS_KEY_ID}/${alcance}, SignedHeaders=${firmadas}, Signature=${firma}` } })
  if (!r.ok) throw new Error(`R2 ${r.status}`)
  const publica = R2 + llave.split('/').map(encodeURIComponent).join('/')
  if ((await fetch(publica, { method: 'HEAD' })).status !== 200) throw new Error('R2 no lo sirve')
  return publica
}

const filas: any[] = []
for (let desde = 0; ; desde += 500) {
  const { data, error } = await db.from('publicaciones_programadas').select('id,estado,origen,media_urls,parametros,generacion').in('estado', estados).range(desde, desde + 499)
  if (error) throw error
  filas.push(...(data || []))
  if (!data || data.length < 500) break
}
const conSb = filas.filter((f) => !!JSON.stringify([f.media_urls, f.parametros, f.generacion]).match(patron))
const urls = new Set<string>()
for (const f of conSb) for (const u of JSON.stringify([f.media_urls, f.parametros, f.generacion]).match(patron) || []) urls.add(u)
console.log(`Filas ${estados.join('/')}: ${filas.length} · con Supabase: ${conSb.length} · direcciones distintas: ${urls.size}`)
const porEstado: Record<string, number> = {}; for (const f of conSb) porEstado[f.estado] = (porEstado[f.estado] || 0) + 1
console.log('Por estado:', JSON.stringify(porEstado))

// Comprobar cada dirección en R2 (de a 8 en paralelo)
const ok = new Map<string, string>(), faltan: string[] = []
const lista = [...urls]
for (let i = 0; i < lista.length; i += 8) {
  await Promise.all(lista.slice(i, i + 8).map(async (u) => {
    const r2 = R2 + u.slice(SB.length)
    const r = await fetch(r2, { method: 'HEAD' }).catch(() => null)
    if (r?.status === 200) ok.set(u, r2); else faltan.push(u)
  }))
}
console.log(`En R2 con 200: ${ok.size} · faltan en R2: ${faltan.length}`)
// Los que faltan (piezas hechas después de la copia del 2026-11-11): con --aplicar se copian de Supabase a R2 y se comprueban
const sinCopia: string[] = []
for (const u of faltan) {
  if (!aplicar) { sinCopia.push(u); continue }
  const r = await fetch(u).catch(() => null)
  if (!r?.ok) { sinCopia.push(u); continue }
  const datos = Buffer.from(await r.arrayBuffer())
  try { ok.set(u, await subirR2(decodeURIComponent(u.slice(SB.length)), datos, r.headers.get('content-type') || 'application/octet-stream')) } catch (e) { console.log('  no se pudo copiar', u.slice(SB.length), (e as Error).message); sinCopia.push(u) }
}
if (aplicar) console.log(`Copiados ahora a R2: ${faltan.length - sinCopia.length} · sin copia: ${sinCopia.length}`)
for (const u of sinCopia.slice(0, 15)) console.log('  sin copia', u.slice(SB.length))

let cambiadas = 0, parciales = 0
const cambiar = (v: unknown) => JSON.parse(JSON.stringify(v ?? null).replace(patron, (u) => ok.get(u) || u))
const lotes = conSb.map((f) => ({ id: f.id, media_urls: cambiar(f.media_urls), parametros: cambiar(f.parametros), generacion: cambiar(f.generacion), quedan: (JSON.stringify([f.media_urls, f.parametros, f.generacion]).match(patron) || []).some((u) => !ok.has(u)) }))
if (aplicar) {
  for (let i = 0; i < lotes.length; i += 10) {
    for (const l of lotes.slice(i, i + 10)) {
      const { error } = await db.from('publicaciones_programadas').update({ media_urls: l.media_urls, parametros: l.parametros, generacion: l.generacion }).eq('id', l.id)
      if (error) console.log('error', l.id, error.message); else { cambiadas++; if (l.quedan) parciales++ }
    }
    await new Promise((r) => setTimeout(r, 1500))
  }
  console.log(`Reescritas: ${cambiadas} (con alguna dirección que sigue en Supabase porque falta en R2: ${parciales})`)
} else console.log('Simulacro: no se escribió nada. Con --aplicar se reescriben', lotes.length, 'filas.')
