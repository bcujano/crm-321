// Plan estratégico, lunes 23-nov, orden 2: replicar R-ZV8U de AiUDA (Interfaz nocturna; 9,6×, 9 comentarios, 21 guardados, 2 leads) en 2 variantes
// de gancho como reel de prueba (trial_params), con la oferta aprobada de AiUDA para sistemas IA. Uso: npx tsx scripts/replica-rzv8u-2026-11-23.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const { parametrosBase, contextoMarca, filaPieza, lineasDeMatriz, textoLinea } = await import('../src/lib/marketing/produccion-continua')
const { lineasYOfertas } = await import('../src/lib/marketing/lineas-ofertas')
const { textoReplica, textoVariante } = await import('../src/lib/marketing/reels-prueba')
const { prepararParaFabrica } = await import('../src/lib/marketing/fabrica')
const aplicar = process.argv.includes('--aplicar')
const AIUDA = '434a1df5-96c0-4a5d-9203-6606fbf8557f'

const { data: orig } = await db.from('publicaciones_programadas').select('id,parametros,guion:generacion->estudio->>guion').eq('parametros->>codigo_pieza', 'R-ZV8U').single()
const { data: m } = await db.from('estudio_biblioteca').select('id,nombre,empresa_id,contenido').eq('id', AIUDA).single()
const [mm] = await lineasYOfertas(db, AIUDA)
const linea = lineasDeMatriz(mm).find((l) => l.id === 'sistemas')!
const rec = linea.recursos?.[0]
if (!rec) throw new Error('La línea de sistemas de AiUDA no tiene oferta aprobada')
const marca = { ...(m as any), contenido: { ...(m as any).contenido, produccion: { ...(m as any).contenido.produccion, palabras_clave: [{ palabra: rec.palabra, destino: `${linea.nombre}: ${rec.nombre}` }] } } }
const ganador = { id: (orig as any).id, estilo: 'interfaz-nocturna', intencion: 'captar', guion: (orig as any).guion || '', tipo_gancho: (orig as any).parametros?.gancho_prueba, replicas: 0 }
const grupo = crypto.randomUUID()
const cuandos = ['2026-11-24T16:00:00Z', '2026-11-24T21:45:00Z']   // 11:00 y 16:45 de Quito, fuera de los turnos de AiUDA
const filas = []
for (const [i, cuando] of cuandos.entries()) {
  const v = i + 1
  const tema = [v === 1 ? `${textoReplica(ganador)}\nREEL DE PRUEBA (variante 1 de ${cuandos.length}): sale primero a personas que NO siguen la cuenta; los primeros 3 segundos deciden.` : textoVariante(v),
    textoLinea(linea), contextoMarca(marca as any, undefined, [], 'captar')].join('\n')
  const p: Record<string, unknown> = { ...parametrosBase(marca as any, 'reel', 'interfaz-nocturna', 'continua', 'captar'), tema, cartera: 'variacion', replica_de: ganador.id,
    prueba_reel: { grupo, variante: v, ranura: 'rinde', estrategia: 'SS_PERFORMANCE' }, palabra_asignada: rec.palabra, recurso_id: rec.id, linea_negocio: linea.id, plan_orden: 'plan-lunes-2026-11-23-rzv8u' }
  const err = await prepararParaFabrica(db, p, { marca_agua: { marca_id: AIUDA, modo: 'texto', cada: 5 } })
  if (err) throw new Error(err)
  filas.push({ ...filaPieza(marca as any, 'reel', new Date(cuando), p), created_at: `2026-11-15T00:0${v}:00Z` })   // el estudio las toma primero
  console.log(`variante ${v}: ${cuando} · ${rec.palabra} · palabra_clave=${p.palabra_clave} · intención=${p.intencion}`)
}
if (!aplicar) process.exit(0)
const { data: ins, error } = await db.from('publicaciones_programadas').insert(filas).select('id')
if (error) throw error
await db.from('publicaciones_eventos').insert((ins || []).map((x: any) => ({ pieza_id: x.id, tipo: 'creada', actor: 'plan estratégico (revisión del lunes)', detalle: { replica_de: 'R-ZV8U', grupo } })))
console.log('creadas', (ins || []).map((x: any) => x.id))
