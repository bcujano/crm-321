// Prueba del setter de redes con personas INVENTADAS (Byron, 2026-11-03): comentario con palabra clave → privado → conversación hasta la
// videollamada o la reserva, y una respuesta a una historia («Responde BLACK»). Rutas reales con `probar: true`: no toca Meta ni el
// calendario (la cita queda simulada), los leads quedan marcados como prueba y al final se borra todo lo que creó la prueba.
//   npx tsx scripts/prueba-setter-redes.mts <id de pieza publicada con palabra clave>
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
process.env.N8N_WEBHOOK_SECRET ||= 'prueba-local'
const { NextRequest } = await import('next/server')
const palabraClave = await import('../src/app/api/meta/palabra-clave/route.ts')
const responder = await import('../src/app/api/meta/responder/route.ts')
const { getServiceClient } = await import('../src/lib/supabase.ts')
const db = getServiceClient()
const llamar = async (ruta: { POST: (r: InstanceType<typeof NextRequest>) => Promise<Response> }, b: Record<string, unknown>) =>
  (await ruta.POST(new NextRequest('http://local/api', { method: 'POST', headers: { 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET!, 'content-type': 'application/json' }, body: JSON.stringify({ probar: true, ...b }) }))).json()

const { data: pieza } = await db.from('publicaciones_programadas').select('id,parametros,resultado').eq('id', process.argv[2]).single()
const ig = (pieza!.resultado as { media_id?: string }[]).find((r) => r.media_id)?.media_id
const palabra = String((pieza!.parametros as { palabra_clave: string }).palabra_clave)
const CUENTA_IG_321 = (pieza!.parametros as { cuenta_ig?: string }).cuenta_ig || '17841445688986577'
const salida: string[] = []
const leads = new Set<string>()
const dm = async (quien: string, id: string, texto: string) => {
  const r = await llamar(responder, { cuenta_id: CUENTA_IG_321, canal: 'IG_DM', texto, reply_id: id, nombre: quien, setter: true })
  if (r.lead_id) leads.add(r.lead_id)
  salida.push(`**${quien}:** ${texto}\n\n**Setter:** ${r.respuesta ?? `(no respondió el setter: ${r.motivo || JSON.stringify(r).slice(0, 200)})`}${r.accion ? `\n\n_acción: ${r.accion}${r.cita ? ` · cita: ${r.cita} (simulada)` : ''}${r.quitado?.length ? ` · control: ${r.quitado.join('; ')}` : ''}_` : ''}\n`)
}

// 1. Responde «CEO» a una historia de Black Friday (llega como privado, sin comentario previo) y conversa hasta la cita y la reserva.
salida.push(`## Persona 1: responde CEO a una historia y conversa por privado
`)
for (const t of ['CEO', 'Hola, quiero una suite para Airbnb en Montañita, ¿cuánto sale?', 'Sí tengo terreno, invertiría unos $35.000 al contado y quiero empezar en enero',
  'Decido yo con mi esposa. ¿Puedo hablar con Byron directamente?', 'El primero me queda bien', 'Perfecto. ¿Y cómo hago para reservar?'])
  await dm('prueba.setter.uno', 'prueba-setter-1', t)

// 2. Responde «AIRBNB» sin terreno: nada de fechas.
salida.push(`## Persona 2: responde AIRBNB a una historia, sin terreno
`)
for (const t of ['AIRBNB', 'No tengo terreno todavía, estoy viendo uno en Tumbaco. ¿Para cuándo me lo entregan?']) await dm('prueba.setter.dos', 'prueba-setter-2', t)

// 3. Comenta la palabra de una pieza que no es de cargotectura: su privado NO lo toma el setter (sigue la voz de la marca).
const c = await llamar(palabraClave, { media_id: ig, comment_id: 'prueba-setter-c3', texto: palabra, usuario: 'prueba.setter.tres', de_id: 'prueba-setter-3' })
if (c.lead_id) leads.add(c.lead_id)
salida.push(`## Persona 3: comenta ${palabra} en una pieza de crédito (no es cargotectura)

**Respuesta pública:** ${c.textos?.respuesta}

**Primer privado:**

${c.textos?.dm}
`)
const r3 = await llamar(responder, { cuenta_id: CUENTA_IG_321, canal: 'IG_DM', texto: 'Hola, quiero comprar casa en Cumbayá', reply_id: 'prueba-setter-3', nombre: 'prueba.setter.tres', setter: true })
salida.push(`**prueba.setter.tres:** Hola, quiero comprar casa en Cumbayá

**Responde:** ${r3.setter ? 'el setter (MAL)' : 'la voz de la marca, no el setter (bien)'} — «${r3.respuesta}»
`)

const { data: final } = await db.from('leads').select('nombre,source,service_type,stage,temperature,tiene_terreno,presupuesto_estimado,ubicacion_proyecto,servicio_detalle,tags,es_prueba').in('id', [...leads])
salida.push(`## Cómo quedaron los leads (antes de borrar)\n${(final || []).map((l) => `- ${JSON.stringify(l)}`).join('\n')}\n`)
await db.from('lead_activities').delete().in('lead_id', [...leads])
await db.from('citas').delete().in('lead_id', [...leads])
await db.from('leads').delete().in('id', [...leads]).eq('es_prueba', true)
const { data: queda } = await db.from('leads').select('id').in('id', [...leads])
salida.push(`## Limpieza\n- Leads de prueba borrados: ${leads.size - (queda?.length || 0)} de ${leads.size}\n`)
const texto = `# Prueba: setter de redes (${new Date().toISOString().slice(0, 16)})\n\nPieza ${process.argv[2]} · palabra ${palabra}. Personas inventadas; sin Meta ni calendario.\n\n${salida.join('\n')}`
fs.writeFileSync(process.env.SALIDA || 'prueba-setter-redes.md', texto)
console.log(texto)
