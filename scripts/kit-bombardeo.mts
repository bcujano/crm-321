// Plan estratégico 2026-11-19 (noche, 3): bombardeo orgánico del kit «Reels con IA para inmobiliarias» dentro de las 45 al día.
// Byron: «Publicamos el kit de $25, pero bombardeamos… Copia tal cual lo que sirva de la competencia, ATOM por ejemplo, y así lo adaptas a AiUDA».
// 1) Sube a R2 los reels de muestra del kit (docs/capturas/kit-reels/motion) para que cada pieza los muestre.
// 2) Encargos del plan en AiUDA (4 reels + 2 carruseles al día) y Byron (2 + 1, línea IA), con palabra KIT y aprobación manual («dale»).
// 3) Un estilo nuevo por cada cuenta referente (10), por crear en la PC, para AiUDA y Byron. Byron los aprueba o descarta.
// Uso: npx tsx scripts/kit-bombardeo.mts [--aplicar]   (sin --aplicar solo muestra). Si cambia el precio en el catálogo, se vuelve a correr.
import fs from 'fs'
import path from 'path'
import { createHash, createHmac } from 'crypto'
import type { EncargoPlan, PalabraDestino, TurnoProduccion } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const ORDEN = 'plan-2026-11-19/kit', DESDE = '2026-11-20', HASTA = '2026-12-13'

// Subida a R2 con firma S3 v4 (igual que scripts/r2-reescribir-cola.mts)
const R2 = process.env.R2_PUBLIC_URL!.replace(/\/$/, '') + '/'
async function subirR2(llave: string, datos: Buffer, tipo: string): Promise<string> {
  const publica = R2 + llave.split('/').map(encodeURIComponent).join('/')
  if ((await fetch(publica, { method: 'HEAD' })).status === 200) return publica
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
  if ((await fetch(publica, { method: 'HEAD' })).status !== 200) throw new Error('R2 no lo sirve')
  return publica
}

// 1) Muestras del kit
const DIR = 'docs/capturas/kit-reels/motion'
const NOMBRE: Record<string, string> = { plano: 'plano animado', recorrido: 'recorrido', cifras: 'cifras', comparativa: 'comparativa' }
const muestras: { mp4: string; png: string; nombre: string }[] = []
for (const f of fs.readdirSync(DIR).filter((x) => /^[AB]-\w+\.mp4$/.test(x)).sort()) {
  const base = f.replace(/\.mp4$/, ''), [ver, est] = base.split('-')
  const nombre = `Reel hecho con el kit (versión ${ver}, plantilla ${NOMBRE[est] || est})`
  if (!aplicar) { muestras.push({ mp4: f, png: base + '.png', nombre }); continue }
  const mp4 = await subirR2(`ai-generated-ads/kit-reels/muestras/${f}`, fs.readFileSync(path.join(DIR, f)), 'video/mp4')
  const png = await subirR2(`ai-generated-ads/kit-reels/muestras/${base}.png`, fs.readFileSync(path.join(DIR, base + '.png')), 'image/png')
  muestras.push({ mp4, png, nombre })
}
console.log('Muestras:', muestras.length, muestras.map((m) => m.mp4.split('/').pop()).join(', '))
const AVISO = 'MUESTRA REAL DEL KIT que vendemos: muéstrala en pantalla (completa o en tramos) como prueba de lo que entrega el kit. Es nuestra; no la describas sin mostrarla.'
const adjReel = muestras.map((m) => ({ tipo: 'muestra_kit', nombre: m.nombre, url: m.mp4, texto: AVISO }))
const adjCarr = muestras.map((m) => ({ tipo: 'muestra_kit', nombre: m.nombre + ' (hoja de cuadros)', url: m.png, texto: AVISO }))

// Precio leído del catálogo (nunca escrito a mano)
const { data: cat } = await db.from('catalogo_aiuda').select('*').eq('codigo', 'KIT_REELS_INMO').maybeSingle()
const precio = cat ? (cat as any).precio_promo ?? (cat as any).precio_unitario ?? null : null
console.log('Catálogo KIT_REELS_INMO:', cat ? `precio ${precio}` : 'NO ENCONTRADO (la pieza no lleva precio)')

const TEXTO = (quien: string) => [
  `Bombardeo del kit «Reels con IA para inmobiliarias» (${quien}): una pieza que vende el kit a agentes y corredores inmobiliarios.`,
  'Copia la ESTRUCTURA de lo que vende reels con IA en Instagram (ATOM y similares): gancho con una situación del agente (sin tiempo, sin cámara, sin editor), «cero cámara, una frase y sale el reel», el antes y después, la demostración en pantalla con un reel real del kit (adjunto), la oferta con precio único y la llamada a comentar.',
  'Nunca copies sus videos, su música, sus textos literales, su nombre ni su marca.',
  precio != null ? `Precio único del kit: US$ ${precio} (catálogo de AiUDA). Es el único número de precio que puede aparecer.` : 'No pongas precio: no está en el catálogo.',
  'Cierra pidiendo comentar KIT. Anti-repetición: el mismo gancho con otro reel de muestra es repetición; cambia la situación.',
].join(' ')

const KIT: PalabraDestino = { palabra: 'KIT', destino: 'el kit «Reels con IA para inmobiliarias»', entregable: 'el kit por WhatsApp con su enlace de pago' }
const ENCARGOS: Record<string, { reels: string[]; carr: string[]; quien: string }> = {
  '@aiuda.ia': { reels: ['07:30', '10:30', '13:00', '21:00'], carr: ['12:00', '20:00'], quien: 'AiUDA' },
  '@soybyroncujano': { reels: ['10:00', '16:30'], carr: ['12:30'], quien: 'Byron, en primera persona, línea de IA inmobiliaria' },
}

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
const idDe: Record<string, string> = {}
for (const m of marcas || []) {
  const c = m.contenido as any, e = ENCARGOS[c.cuenta]; idDe[c.cuenta] = m.id
  if (!e || !c.produccion) continue
  const nuevos: EncargoPlan[] = [
    ...e.reels.map((hora) => ({ orden: ORDEN, desde: DESDE, hasta: HASTA, hora, tipo: 'reel' as const, texto: TEXTO(e.quien), adjuntos: adjReel, aprobacion: 'manual' as const })),
    ...e.carr.map((hora) => ({ orden: ORDEN, desde: DESDE, hasta: HASTA, hora, tipo: 'carrusel' as const, texto: TEXTO(e.quien), adjuntos: adjCarr, aprobacion: 'manual' as const })),
  ]
  const plan = [...nuevos, ...(c.produccion.plan || []).filter((x: EncargoPlan) => x.orden !== ORDEN)]
  const palabras = [...(c.produccion.palabras_clave || []).filter((x: PalabraDestino) => x.palabra !== 'KIT'), KIT]
  // Byron: los turnos del kit van en la línea IA
  const turnos = (c.produccion.turnos as TurnoProduccion[]).map((t) => c.cuenta === '@soybyroncujano' && (t.tipo === 'reel' ? e.reels : e.carr).includes(t.hora) ? { ...t, lineas: ['ia'] as TurnoProduccion['lineas'] } : t)
  const faltan = [...e.reels.map((h) => `${h} reel`), ...e.carr.map((h) => `${h} carrusel`)].filter((x) => !turnos.some((t) => `${t.hora} ${t.tipo}` === x))
  if (faltan.length) throw new Error(`${m.nombre}: no hay turno para ${faltan.join(', ')}`)
  console.log(m.nombre, '→', nuevos.length, 'encargos del kit:', nuevos.map((x) => `${x.hora} ${x.tipo}`).join(' · '), '| palabras:', palabras.map((x: PalabraDestino) => x.palabra).join(', '))
  if (aplicar) {
    const { error: er } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, plan, palabras_clave: palabras, turnos } } }).eq('id', m.id)
    if (er) console.log('  error', er.message)
    await new Promise((r) => setTimeout(r, 800))
  }
}

// 3) Un estilo por cuenta referente (el guardado que mejor muestra su formato)
const REFS: Record<string, string> = {
  proyecto_atom: '41f13fa0-e820-4b36-8ba5-9d3c58a6654d', metodoatomico_: '8a49c1a6-cee3-4894-b56b-a9f05709921b', 'viani.pro': '9c6003aa-77ad-4fe9-81e4-59bef9b9c5b8',
  'davidmadrazo.ia': '4f494ebc-6767-4ecc-8c74-8ae2e516a1fa', 'gabrieltomaz.ia': 'fc1ea0af-a83d-406b-90b5-40bb99125371', curiosogin: 'd386cf83-72fa-4499-a439-ed868f00ef76',
  fedecaball: '52879f3e-b450-439f-99d5-4143a09c6710', estrategas_ia: 'c6dc4b64-5c6e-4fe5-83b3-b6fe47acc296', bencorde: 'b2759175-0a88-4ff0-9ece-2ba15e53e772',
  tinchotips: '13732709-ebab-4f36-b675-2c4d9aa55633',
}
const cuentas = [idDe['@aiuda.ia'], idDe['@soybyroncujano']].filter(Boolean)
const { data: ya } = await db.from('estudio_biblioteca').select('contenido->>referencia_id').eq('tipo', 'estilo')
const hechos = new Set((ya || []).map((x: any) => x.referencia_id))
const filas = []
for (const [cuenta, id] of Object.entries(REFS)) {
  if (hechos.has(id)) { console.log('estilo ya pedido para', cuenta); continue }
  const { data: ref } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('id', id).single()
  const url = (ref?.contenido as any)?.url
  if (!url) { console.log('sin video:', cuenta); continue }
  filas.push({ tipo: 'estilo', motor: 'hyperframes', nombre: 'Estilo nuevo (analizando la referencia…)', tags: ['estilo-reel'],
    contenido: { kit: 'reel', estado: 'por_crear', referencia_url: String(url).slice(0, 800), referencia_id: id, referencia_nombre: String(ref!.nombre).slice(0, 200), referencia_cuenta: cuenta, cuentas,
      indicaciones: `Plan estratégico 2026-11-19 (bombardeo del kit de reels con IA, orden de Byron: «copia tal cual lo que sirva de la competencia… y así lo adaptas a AiUDA»). Estilo fiel a @${cuenta}: su formato, su ritmo, su forma de gancho y de demostrar y su voz, para AiUDA y Byron vendiendo el kit «Reels con IA para inmobiliarias» a agentes inmobiliarios. Nunca sus videos, música, textos literales, nombre ni marca. El reel de ejemplo vende el kit y muestra un reel real del kit.` } })
}
console.log('Estilos por crear:', filas.length)
if (aplicar && filas.length) { const { error: e } = await db.from('estudio_biblioteca').insert(filas); if (e) console.log('  error estilos', e.message) }
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
