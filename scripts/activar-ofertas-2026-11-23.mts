// «Dale» de Byron (vía dirección, 2026-11-23: «coherente con el contenido y recurso»): activa las ofertas con regalo real y deja su
// privado nombrando exactamente lo que se entrega. Valida con la misma regla de la pantalla (problemasDe) antes de escribir.
// Uso: npx tsx scripts/activar-ofertas-2026-11-23.mts [--aplicar]
import fs from 'fs'
import { problemasDe, type Recurso } from '../src/lib/marketing/recursos'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const P = (palabra: string, regalo: string, pregunta: string) => `¡Hola! Gracias por comentar ${palabra}. Te paso ${regalo}. Antes, ${pregunta}`

const TEXTOS: Record<string, Partial<Recurso>> = {
  CASA: { mensaje_privado: P('CASA', 'el ebook «Construye tu casa con contenedores en Ecuador»', '¿en qué ciudad sería tu casa?') },
  PRECIO: { nombre: 'Qué casa en contenedor te cabe en tu terreno y cuánto cuesta (videollamada con cotización)',
    mensaje_privado: '¡Hola! Gracias por comentar PRECIO. Te digo qué casa en contenedor te cabe en tu terreno y cuánto cuesta, y lo vemos en una videollamada con tu cotización. Para eso necesito dos datos: ¿en qué ciudad está tu terreno y cuánto mide (frente y fondo, o los metros cuadrados)?',
    preguntas: ['¿En qué ciudad está tu terreno y cuánto mide?', '¿Para cuándo quieres construir?'] },
  LANZAMIENTO: { mensaje_privado: P('LANZAMIENTO', 'el plan de lanzamiento en 30 días con 30 ideas de contenido', '¿qué proyecto vas a lanzar y para cuándo?') },
  MERCADO: { mensaje_privado: P('MERCADO', 'los 20 prompts para tu estudio de mercado inmobiliario', '¿en qué ciudad está el proyecto que quieres estudiar?') },
  CREDITO: { mensaje_privado: P('CREDITO', 'la lista de lo que pide el banco para tu crédito puente', '¿para qué proyecto buscas el crédito y en qué ciudad?') },
  ANTEPROYECTO: { mensaje_privado: P('ANTEPROYECTO', 'la lista de control del anteproyecto', '¿qué vas a construir y dónde?') },
  OBRA: { mensaje_privado: P('OBRA', 'la lista de control para arrancar la obra', '¿qué obra vas a arrancar y cuándo?') },
  ENTREGA: { mensaje_privado: P('ENTREGA', 'la lista de entrega y cierre con los mensajes para tus compradores', '¿cuántas unidades estás por entregar?') },
  PROYECTO: { mensaje_privado: P('PROYECTO', 'el guion de llamada para la preventa en planos', '¿qué proyecto tienes en mente y dónde?') },
  INVERSIONISTAS: { mensaje_privado: P('INVERSIONISTAS', 'el guion para presentar tu proyecto a inversionistas', '¿qué proyecto quieres presentar y cuánto capital buscas?') },
}

const { data } = await db.from('marketing_recursos').select('*').neq('estado', 'archivado')
const todos = (data || []) as Recurso[]
let malas = 0
for (const [w, t] of Object.entries(TEXTOS)) {
  const r = todos.find((x) => x.palabra === w)
  if (!r) { console.log('NO EXISTE', w); malas++; continue }
  const nueva = { ...r, ...t }
  const p = problemasDe(nueva, todos, { paraAprobar: true })
  console.log(p.length ? `✗ ${w}: ${p.join(' ')}` : `✓ ${w} (${r.estado}) → ${nueva.mensaje_privado}`)
  if (p.length) { malas++; continue }
  if (aplicar) {
    const { error } = await db.from('marketing_recursos').update({ ...t, estado: 'aprobado', aprobado_por: 'Byron (vía dirección general, 2026-11-23)', aprobado_en: new Date().toISOString(), actualizado_en: new Date().toISOString() }).eq('id', r.id)
    console.log('   ', error ? `error: ${error.message}` : 'activada')
    await new Promise((s) => setTimeout(s, 300))
  }
}
console.log(malas ? `${malas} con problemas` : 'todo coherente', aplicar ? '' : '· simulacro (usa --aplicar)')
