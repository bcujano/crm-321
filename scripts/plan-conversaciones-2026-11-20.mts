// Plan estratégico 2026-11-20: el orgánico se mide por CONVERSACIONES (docs/handoff/marketing-estrategia-contenido.md §2026-11-20).
// 1) Palabras por cuenta: AiUDA y Byron KIT (kit de $25) o REELS (fábrica de reels); SISTEMA solo en «Mi constructora…»; 321 CASA/SUITE/TERRENO.
//    Regla de una sola acción en `reglas_contenido` (va en el encargo de cada pieza, también noticias).
// 2) Piezas ya aprobadas («pendiente») sin palabra: vuelven a «por aprobar» (no se publican sin palabra).
// 3) Reprograma la pieza 54348235 (321, «Reel timeout» de Instagram) en el siguiente hueco libre de 321.
// Uso: npx tsx scripts/plan-conversaciones-2026-11-20.mts [--aplicar]
import fs from 'fs'
import type { PalabraDestino } from '../src/lib/marketing/produccion-continua'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const pausa = () => new Promise((r) => setTimeout(r, 800))

const ACCION = [
  'UNA SOLA ACCIÓN (plan 2026-11-20, el orgánico se mide por conversaciones): la pieza termina pidiendo comentar o escribir SU palabra clave, y nada más (ni «sígueme», ni «guarda», ni dos palabras).',
  'La palabra va dicha o escrita EN PANTALLA, en el CIERRE y en el TEXTO de la publicación, con lo que recibe la persona («Comenta CASA y te mando el ebook»). Si el estilo lo permite, se ve antes del segundo 3, en el gancho.',
].join('\n')
const SIST = { palabra: 'SISTEMA', destino: 'SOLO en las piezas «Mi constructora funciona con este sistema» (el Sistema de Gestión IA); en ninguna otra', entregable: 'conversación con un asesor de AiUDA por WhatsApp' }
const KIT = { palabra: 'KIT', destino: 'el kit «Reels con IA para inmobiliarias» (la persona hace sus propios reels)', entregable: 'el kit por WhatsApp con su enlace de pago' }
const REELS = { palabra: 'REELS', destino: 'la fábrica de reels de AiUDA (se los hacemos nosotros)', entregable: 'conversación con un asesor de AiUDA por WhatsApp' }
const PALABRAS: Record<string, PalabraDestino[] | null> = {
  '@aiuda.ia': [KIT, REELS, SIST],
  '@soybyroncujano': [KIT, REELS, SIST],
  '@tresdosuno.inmo': null,   // se quedan CASA, SUITE, TERRENO
}

const { data: marcas, error } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('tipo', 'marca')
if (error) throw error
let id321 = '', ig321 = ''
for (const m of marcas || []) {
  const c = m.contenido as any
  if (!(c.cuenta in PALABRAS) || !c.produccion) continue
  if (c.cuenta === '@tresdosuno.inmo') { id321 = m.id; ig321 = c.redes?.ig_id }
  const palabras = PALABRAS[c.cuenta] || c.produccion.palabras_clave
  const previas = String(c.produccion.reglas_contenido || '').split('\nUNA SOLA ACCIÓN')[0]
  const reglas = `${previas}\n${ACCION}`
  console.log(m.nombre, 'palabras:', palabras.map((x: PalabraDestino) => x.palabra).join(', '))
  if (aplicar) { const { error: e } = await db.from('estudio_biblioteca').update({ contenido: { ...c, produccion: { ...c.produccion, palabras_clave: palabras, reglas_contenido: reglas } } }).eq('id', m.id); if (e) console.log('  error', e.message); await pausa() }
}

// 2) Aprobadas sin palabra (reels y carruseles de la fábrica)
const { data: sin } = await db.from('publicaciones_programadas').select('id,tipo,fecha_programada,propiedad_nombre,caption').eq('estado', 'pendiente').eq('origen', 'ia').in('tipo', ['reel', 'carrusel']).is('parametros->>palabra_clave', null)
const sinPalabra = (sin || []).filter((p: any) => !/\b(comenta|escribe|escríbeme)\b[^.]{0,30}\b[A-ZÁÉÍÓÚÑ]{3,}\b/.test(String(p.caption || '')))
console.log('Aprobadas sin palabra:', sinPalabra.length, sinPalabra.map((p: any) => `${p.propiedad_nombre} ${p.tipo} ${p.fecha_programada.slice(0, 16)}`).join(' | '))
if (aplicar && sinPalabra.length) {
  const { error: e } = await db.from('publicaciones_programadas').update({ estado: 'por_aprobar', aprobado_por: null, aprobado_at: null, updated_at: new Date().toISOString() }).in('id', sinPalabra.map((p: any) => p.id))
  if (e) console.log('  error', e.message)
  await db.from('publicaciones_eventos').insert(sinPalabra.map((p: any) => ({ pieza_id: p.id, tipo: 'rehacer', actor: 'plan estratégico', detalle: { motivo: 'Sin palabra clave: vuelve a «por aprobar» (plan 2026-11-20, ninguna pieza sale sin palabra)' } })))
}

// 3) Reprogramar la pieza de 321
const ID = '54348235-937d-4eb4-82d9-276e11e746cf'
const { data: pz } = await db.from('publicaciones_programadas').select('id,estado,error_mensaje,parametros->>cuenta_ig').eq('id', ID).single()
const { data: ag } = await db.from('publicaciones_programadas').select('fecha_programada').eq('parametros->>cuenta_ig', ig321).in('estado', ['pendiente', 'publicando', 'publicado', 'por_aprobar'])
  .gte('fecha_programada', new Date(Date.now() - 3600e3).toISOString()).lte('fecha_programada', new Date(Date.now() + 2 * 86400e3).toISOString())
const ocupadas = (ag || []).map((a: any) => Date.parse(a.fecha_programada))
let t = Math.ceil((Date.now() + 30 * 60e3) / (30 * 60e3)) * 30 * 60e3
while (ocupadas.some((o) => Math.abs(o - t) < 60 * 60e3)) t += 30 * 60e3
console.log('Pieza', ID.slice(0, 8), pz?.estado, pz?.error_mensaje, '→ hueco', new Date(t).toISOString(), `(${new Date(t - 5 * 3600e3).toISOString().slice(11, 16)} Ecuador)`)
if (aplicar && pz?.estado === 'error') {
  const { error: e } = await db.from('publicaciones_programadas').update({ estado: 'pendiente', fecha_programada: new Date(t).toISOString(), intentos: 0, error_mensaje: null, updated_at: new Date().toISOString() }).eq('id', ID)
  if (e) console.log('  error', e.message)
  await db.from('publicaciones_eventos').insert({ pieza_id: ID, tipo: 'programada', actor: 'plan estratégico', detalle: { motivo: 'Reprogramada tras «Reel timeout» de Instagram (el video estaba bien)', cuando: new Date(t).toISOString() } })
}
void id321
if (!aplicar) console.log('Simulacro: no se escribió nada (usa --aplicar).')
