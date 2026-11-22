// Dirección general 2026-11-22 («dale» de Byron): reels de prueba (2 variantes), cartera 70/20/10 e historias de embudo diarias en las 3 cuentas.
// Escribe en la ficha de cada marca (estudio_biblioteca, tipo marca → contenido.produccion). Uso: npx tsx scripts/cartera-pruebas-historias-2026-11-22.mts [--aplicar]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')

const HORAS = ['08:30', '11:30', '14:30', '17:30', '20:30']
const REAL = 'Solo lo real: si hay foto real en el material de la marca, úsala; si no, dibuja el proceso sin hacerlo pasar por foto de obra o de cliente. Ninguna cifra inventada.'
const pasos = (detras: string, encuesta: string, prueba: string, objecion: string) => [
  { id: 'detras', intencion: 'conversar', texto: `Detrás de escena: ${detras} Una frase corta, sin vender. ${REAL}` },
  { id: 'encuesta', intencion: 'conversar', texto: `Encuesta de calificación: ${encuesta} Opciones grandes, una debajo de otra; «Responde a esta historia con tu opción».` },
  { id: 'prueba', intencion: 'compartir', texto: `Prueba: ${prueba} ${REAL}` },
  { id: 'objecion', intencion: 'conversar', texto: `La duda que frena: ${objecion} «Respóndeme tu duda y te contesto hoy».` },
  { id: 'llamado', intencion: 'captar', texto: 'Llamado a la oferta de la cuenta: qué recibe y «Respóndeme la palabra clave por aquí». Directo, una sola acción.' },
].map((p, i) => ({ ...p, hora: HORAS[i] }))

const CONFIG: Record<string, { pruebas_reel: { activa: boolean; variantes: number }; historias_embudo: unknown }> = {
  '408e9218-163c-4845-9b30-d9fbf337d841': { pruebas_reel: { activa: true, variantes: 2 }, historias_embudo: { activa: true, pasos: pasos(
    'una obra o un contenedor de 321 en proceso, el equipo trabajando o un plano sobre la mesa.',
    '«¿Tienes terreno?» → SÍ · AÚN NO · BUSCO.',
    'algo que 321 ya hizo y está en lo que hace la marca (obra entregada, plano aprobado, etapa cumplida).',
    '«¿Qué te frena para construir?»') } },
  '434a1df5-96c0-4a5d-9203-6606fbf8557f': { pruebas_reel: { activa: true, variantes: 2 }, historias_embudo: { activa: true, pasos: pasos(
    'la pantalla del kit o del curso funcionando (captura real o la interfaz recreada fiel), alguien trabajando con IA.',
    '«¿Ya usas IA?» → NADA · CHATGPT · MÁS.',
    'un reel real hecho con el kit o un resultado de un alumno que dio permiso.',
    '«¿Qué te frena para usar IA en tu negocio?»') } },
  'a08afc6b-f987-4275-9bf5-1e837824a2db': { pruebas_reel: { activa: true, variantes: 2 }, historias_embudo: { activa: true, pasos: pasos(
    'Byron trabajando con IA en su día: el sistema de su constructora en pantalla, un reel saliendo, el agente respondiendo.',
    '«¿Ya usas IA en tu negocio?» → NADA · CHATGPT · MÁS.',
    'el sistema de 321 funcionando de verdad (CRM, agente de WhatsApp, reels hechos solos).',
    '«¿Qué te frena para meter IA en tu negocio?»') } },
}

for (const [id, cfg] of Object.entries(CONFIG)) {
  const { data: m } = await db.from('estudio_biblioteca').select('id,nombre,contenido').eq('id', id).single()
  if (!m) { console.log('no está', id); continue }
  const pr = (m as any).contenido.produccion
  console.log(m.nombre, '· antes:', JSON.stringify({ pruebas_reel: pr.pruebas_reel, embudo: !!pr.historias_embudo }), '→', JSON.stringify(cfg.pruebas_reel), '+ 5 historias')
  if (!aplicar) continue
  const contenido = { ...(m as any).contenido, produccion: { ...pr, ...cfg } }
  const { error } = await db.from('estudio_biblioteca').update({ contenido }).eq('id', id)
  console.log(error ? `error: ${error.message}` : 'aplicado')
  await new Promise((r) => setTimeout(r, 500))
}
