// Prueba del agente de comentarios con comentarios REALES de cada marca, sin enviar nada a Meta: lee las últimas publicaciones de su
// Instagram, toma comentarios de clientes y muestra qué respondería (y qué quitó el control fijo). Solo lectura + OpenAI.
//   npx tsx scripts/redes/probar-respuestas.mts [comentarios por marca=4]
import fs from 'fs'
for (const l of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0 && !l.startsWith('#')) process.env[l.slice(0, i)] ??= l.slice(i + 1).replace(/^"|"$/g, '') }
const { getServiceClient } = await import('../../src/lib/supabase.ts')
const { marcasRedes, mensajesIA, filtrar } = await import('../../src/lib/redes-respuestas.ts')
const { tokenDePagina } = await import('../../src/lib/meta-pagina.ts')
const POR_MARCA = Number(process.argv[2]) || 4
const G = 'https://graph.facebook.com/v22.0/'
const marcas = await marcasRedes(getServiceClient())
for (const m of marcas) {
  console.log(`\n══ ${m.nombre} (@${m.redes.ig_usuario}) · ${m.redes.activo ? 'encendida' : 'apagada'}`)
  const token = await tokenDePagina(m.redes.pagina_id, process.env.META_PAGE_ACCESS_TOKEN || '')
  const media = await (await fetch(`${G}${m.redes.ig_id}/media?fields=id,caption,comments_count,comments.limit(10){text,username,from}&limit=25&access_token=${token}`)).json()
  if (media.error) { console.log('  Meta:', media.error.message); continue }
  const casos = (media.data || []).flatMap((p: any) => (p.comments?.data || []).filter((c: any) => (c.username || c.from?.username) !== m.redes.ig_usuario && c.text?.trim()).map((c: any) => ({ caption: p.caption || '', ...c, username: c.username || c.from?.username || 'alguien' }))).slice(0, POR_MARCA)
  if (!casos.length) console.log('  (sin comentarios de clientes en las últimas 25 publicaciones)')
  // Si la cuenta casi no tiene comentarios, se suman dos preguntas típicas para ver la voz
  const tipicas = [{ text: '¿Cuánto cuesta?', caption: media.data?.[0]?.caption || '', username: 'prueba' }, { text: 'Info por favor', caption: media.data?.[0]?.caption || '', username: 'prueba' }]
  for (const c of casos.length >= 2 ? casos : [...casos, ...tipicas]) {
    const { max, mensajes } = mensajesIA(m, { canal: 'IG_CMT', texto: c.text, nombre: c.username, publicacion: c.caption }, marcas.filter((o) => o.id !== m.id))
    const r = await (await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.REDES_MODELO || 'gpt-4.1-mini', temperature: 0.7, max_tokens: 220, messages: mensajes }) })).json()
    const crudo = r.choices?.[0]?.message?.content || r.error?.message || ''
    const f = filtrar(crudo, m, c.caption, max, c.text)
    console.log(`\n  @${c.username}: «${c.text.slice(0, 120)}»\n  → ${f.avisar ? '[avisa a Byron] ' : ''}${f.texto || '(no se responde)'}${f.quitado.length ? `\n    control fijo: ${f.quitado.join(' · ')}` : ''}`)
  }
}
