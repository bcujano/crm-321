// Activa RETORNO, RENTA, PRESUPUESTO y PREGUNTAS cuando su página responde 200 en producción (dirección 2026-11-23: «activa cada una
// cuando su página responda»). Les pone su enlace y un privado que nombra exactamente lo que se entrega. Valida con problemasDe.
// Uso: npx tsx scripts/activar-recursos-nuevos-2026-11-23.mts [--aplicar]
import fs from 'fs'
import { problemasDe, urlDeRecurso, type Recurso } from '../src/lib/marketing/recursos'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
process.env.NEXT_PUBLIC_APP_URL ||= 'https://crm.321archlab.com'
const { createClient } = await import('@supabase/supabase-js')
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const aplicar = process.argv.includes('--aplicar')
const P = (palabra: string, regalo: string, pregunta: string) => `¡Hola! Gracias por comentar ${palabra}. Te paso ${regalo}. Antes, ${pregunta}`

const NUEVOS: Record<string, Partial<Recurso>> = {
  RETORNO: { tipo: 'landing', url: '/recurso/retorno', nombre: 'Los números de un proyecto real: cabaña de lujo en contenedor para Airbnb en Olón',
    mensaje_privado: P('RETORNO', 'los números de un proyecto real de 321: una cabaña de lujo en contenedor para Airbnb en Olón, con la fuente de cada cifra', '¿cuánto capital piensas invertir y en qué plazo?'), nota: null },
  RENTA: { tipo: 'landing', url: '/recurso/renta', nombre: 'Cuánto factura un departamento en Airbnb, por zona y dormitorios (con fuente)',
    mensaje_privado: P('RENTA', 'cuánto factura al mes un departamento en Airbnb, por zona y por dormitorios, con la fuente de cada dato', '¿en qué zona está tu departamento y cuántos dormitorios tiene?'), nota: null },
  PRESUPUESTO: { tipo: 'landing', url: '/recurso/presupuesto', nombre: 'Qué revisar antes de construir (lista para llegar al presupuesto)',
    mensaje_privado: P('PRESUPUESTO', 'la lista de qué revisar antes de construir, para llegar al presupuesto con todo claro', '¿qué vas a construir o remodelar y dónde?'), nota: null },
  PREGUNTAS: { tipo: 'landing', url: '/byroncujano/regalo-preguntas', nombre: 'Las preguntas antes de poner tu dinero con un desarrollador',
    mensaje_privado: P('PREGUNTAS', 'las preguntas que tienes que hacer antes de poner tu dinero con un desarrollador', '¿ya tienes un proyecto en mente para invertir?'), nota: null },
}

const { data } = await db.from('marketing_recursos').select('*').neq('estado', 'archivado')
const todos = (data || []) as Recurso[]
let n = 0
for (const [w, t] of Object.entries(NUEVOS)) {
  const r = todos.find((x) => x.palabra === w)
  if (!r) { console.log('NO EXISTE', w); continue }
  const url = urlDeRecurso(t.url!)
  const code = await fetch(url, { redirect: 'manual' }).then((x) => x.status, () => 0)
  const p = problemasDe({ ...r, ...t }, todos, { paraAprobar: true })
  console.log(`${w}: ${url} → ${code}${p.length ? ` · ${p.join(' ')}` : ''}`)
  if (code !== 200 || p.length) continue
  if (aplicar) {
    const { error } = await db.from('marketing_recursos').update({ ...t, estado: 'aprobado', aprobado_por: 'Byron (vía dirección general, 2026-11-23)', aprobado_en: new Date().toISOString(), actualizado_en: new Date().toISOString() }).eq('id', r.id)
    console.log('   ', error ? `error: ${error.message}` : 'activada'); if (!error) n++
    await new Promise((s) => setTimeout(s, 300))
  }
}
console.log(aplicar ? `${n} activadas` : 'simulacro (usa --aplicar)')
