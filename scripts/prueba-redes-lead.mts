// Prueba de «comentario con palabra clave → lead» con comentarios INVENTADOS (Byron, 2026-11-03). Llama a la ruta real
// /api/meta/palabra-clave con `probar: true`: no toca Meta (ni respuesta pública ni mensaje privado), el lead queda marcado como prueba
// y al final se borra todo lo que creó la prueba. Usa una pieza ya publicada (su id de Instagram y de Facebook) solo para encontrarla.
//   npx tsx scripts/prueba-redes-lead.mts <id de pieza publicada con palabra clave>
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
process.env.N8N_WEBHOOK_SECRET ||= 'prueba-local'
const { NextRequest } = await import('next/server')
const { POST } = await import('../src/app/api/meta/palabra-clave/route.ts')
const { unirTelefonoDeRedes } = await import('../src/lib/redes-lead-servidor.ts')
const { getServiceClient } = await import('../src/lib/supabase.ts')
const db = getServiceClient()

const piezaId = process.argv[2]
const { data: pieza } = await db.from('publicaciones_programadas').select('id,parametros,resultado').eq('id', piezaId).single()
const ig = (pieza!.resultado as { media_id?: string; post_id?: string }[]).find((r) => r.media_id)?.media_id
const fb = (pieza!.resultado as { media_id?: string; post_id?: string }[]).find((r) => r.post_id)?.post_id
const palabra = String((pieza!.parametros as { palabra_clave: string }).palabra_clave)
const llamar = async (b: Record<string, unknown>) => (await POST(new NextRequest('http://local/api/meta/palabra-clave', { method: 'POST', headers: { 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET!, 'content-type': 'application/json' }, body: JSON.stringify({ probar: true, ...b }) }))).json()

const casos = [
  { nombre: '1. Instagram: comenta la palabra', body: { media_id: ig, comment_id: 'prueba-ig-1', texto: `${palabra.toLowerCase()} por favor`, usuario: 'prueba.bf.uno', de_id: 'prueba-ig-user-1' } },
  { nombre: '2. La misma persona vuelve a comentar (no se duplica)', body: { media_id: ig, comment_id: 'prueba-ig-2', texto: palabra, usuario: 'prueba.bf.uno', de_id: 'prueba-ig-user-1' } },
  { nombre: '3. Facebook: comenta la palabra (pieza por el id de la publicación)', body: { media_id: '', comment_id: `${fb}_990000001`, texto: palabra, usuario: 'Prueba BF Dos', de_id: 'prueba-fb-user-2' } },
  { nombre: '4. Comentario sin la palabra (lo atiende el agente de siempre)', body: { media_id: ig, comment_id: 'prueba-ig-3', texto: 'qué lindo', usuario: 'prueba.bf.tres', de_id: 'prueba-ig-user-3' } },
]
const salida: string[] = []
const leads = new Set<string>()
for (const c of casos) {
  const r = await llamar(c.body)
  if (r.lead_id) leads.add(r.lead_id)
  salida.push(`### ${c.nombre}\nComentario: «${c.body.texto}» de ${c.body.usuario}\n\n- Resultado: ${JSON.stringify({ manejado: r.manejado, red: r.red, comentario: r.comentario, dm: r.dm, lead: r.lead, motivo: r.motivo })}\n- Respuesta pública: ${r.textos?.respuesta ?? '—'}\n- Mensaje privado: ${r.textos?.dm ?? '—'}\n`)
}
// 5. Escribe por WhatsApp desde el enlace del mensaje privado (teléfono de prueba): su lead de redes recibe el teléfono.
const [primero] = [...leads]
const { data: l1 } = await db.from('leads').select('tags').eq('id', primero).single()
const ref = (l1!.tags as string[]).find((t) => t.startsWith('ref:'))!.slice(4)
const tel = '593990000777'
const unido = await unirTelefonoDeRedes(tel, `WhatsApp: ${palabra} (Ref: ${(pieza!.parametros as { codigo_pieza?: string }).codigo_pieza || 'C-XXXX'} · ${ref})`)
const { data: final } = await db.from('leads').select('id,nombre,telefono,source,service_type,stage,tags,pieza_codigo,pieza_via,es_prueba,notas').in('id', [...leads])
const { data: acts } = await db.from('lead_activities').select('lead_id,description').in('lead_id', [...leads]).order('created_at')
salida.push(`### 5. Escribe por WhatsApp con su código (${ref}) desde el teléfono de prueba ${tel}\n- Lead unido: ${unido === primero ? 'sí, el mismo lead de Instagram' : unido}\n`)
salida.push(`### Leads que quedaron (antes de borrar)\n${(final || []).map((l) => `- ${JSON.stringify(l)}`).join('\n')}\n\n### Actividad\n${(acts || []).map((a) => `- ${a.description}`).join('\n')}\n`)
// Limpieza: solo lo que creó esta prueba (marcado como prueba).
await db.from('lead_activities').delete().in('lead_id', [...leads])
await db.from('leads').delete().in('id', [...leads]).eq('es_prueba', true)
const { data: queda } = await db.from('leads').select('id').in('id', [...leads])
salida.push(`### Limpieza\n- Leads de prueba borrados: ${leads.size - (queda?.length || 0)} de ${leads.size}\n`)
const texto = `# Prueba: comentario con palabra clave → lead (${new Date().toISOString().slice(0, 16)})\n\nPieza ${piezaId} · palabra ${palabra}\n\n${salida.join('\n')}`
fs.writeFileSync(process.env.SALIDA || 'prueba-redes-lead.md', texto)
console.log(texto)
