// Crea (envía a revisión de Meta) las plantillas de seguimiento de 321 INMO escritas en `src/lib/inmo-plantillas-copy.ts`.
//   npx --yes tsx --env-file=.env.local scripts/inmo-plantillas/crear-plantillas.mts            → solo valida y muestra (no envía nada)
//   npx --yes tsx --env-file=.env.local scripts/inmo-plantillas/crear-plantillas.mts --crear    → las envía a Meta (las que ya existen se saltan)
// Cuenta: INMO_WA_WABA_ID. Todas llevan el prefijo crm321_. Meta responde en minutos u horas; el estado se ve en Seguimientos → Plantillas de WhatsApp.
import { PIE_PLANTILLAS, PLANTILLAS_INMO } from '../../src/lib/inmo-plantillas-copy'

const waba = process.env.INMO_WA_WABA_ID, token = process.env.INMO_WA_TOKEN || process.env.META_PAGE_ACCESS_TOKEN
const crear = process.argv.includes('--crear')
if (!waba || !token) { console.error('Falta INMO_WA_WABA_ID o el token de Meta'); process.exit(1) }

// Reglas de Meta que se comprueban antes de enviar
const errores: string[] = []
for (const p of PLANTILLAS_INMO) {
  if (!/^[a-z0-9_]{1,512}$/.test(p.nombre) || !p.nombre.startsWith('crm321_')) errores.push(`${p.nombre}: nombre inválido`)
  if (p.encabezado.length > 60) errores.push(`${p.nombre}: encabezado de ${p.encabezado.length} caracteres (máx. 60)`)
  if (p.cuerpo.length > 1024) errores.push(`${p.nombre}: cuerpo de ${p.cuerpo.length} caracteres (máx. 1024)`)
  if (/^\{\{|\}\}\s*$/.test(p.cuerpo.trim())) errores.push(`${p.nombre}: el cuerpo no puede empezar ni terminar con una variable`)
  if (p.botones.length > 3 || p.botones.some((b) => b.length > 25)) errores.push(`${p.nombre}: botones inválidos (máx. 3 de 25 caracteres)`)
  if (!p.cuerpo.includes('{{1}}') || !p.cuerpo.includes('{{2}}')) errores.push(`${p.nombre}: faltan variables`)
}
if (errores.length) { console.error('ERRORES:\n' + errores.join('\n')); process.exit(1) }
console.log(`${PLANTILLAS_INMO.length} plantillas válidas · cuenta ${waba}`)

const existentes = new Set<string>(((await (await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?fields=name&limit=200&access_token=${token}`)).json()).data || []).map((x: { name: string }) => x.name))
for (const p of PLANTILLAS_INMO) {
  if (existentes.has(p.nombre)) { console.log(`= ${p.nombre}: ya existe`); continue }
  if (!crear) { console.log(`· ${p.nombre} [${p.categoria}] ${p.cuerpo.length} car., ${p.botones.length} botones (se enviaría)`); continue }
  const body = {
    name: p.nombre, language: 'es', category: p.categoria, allow_category_change: true,
    components: [
      { type: 'HEADER', format: 'TEXT', text: p.encabezado },
      { type: 'BODY', text: p.cuerpo, example: { body_text: [p.ejemplo] } },
      { type: 'FOOTER', text: PIE_PLANTILLAS },
      { type: 'BUTTONS', buttons: p.botones.map((text) => ({ type: 'QUICK_REPLY', text })) },
    ],
  }
  const r = await fetch(`https://graph.facebook.com/v22.0/${waba}/message_templates?access_token=${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json()
  console.log(r.ok ? `✔ ${p.nombre}: ${j.status || 'enviada'} (${j.category || p.categoria}) id ${j.id}` : `✘ ${p.nombre}: ${j.error?.error_user_msg || j.error?.message || r.status}`)
  await new Promise((res) => setTimeout(res, 400))
}
